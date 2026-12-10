import json
import os
import re
import uuid
from datetime import date, datetime, timezone
from functools import wraps

import firebase_admin
from dotenv import load_dotenv
from firebase_admin import auth as firebase_auth
from firebase_admin import credentials
from flask import Flask, g, jsonify, request
from flask_cors import CORS
from werkzeug.exceptions import HTTPException
from supabase import create_client


#! LE O .ENV (SO EXISTE NO MEU PC). NA VERCEL AS VARIAVEIS VEM DAS CONFIGURACOES
load_dotenv()

app = Flask(__name__)
CORS(app)

DOMINIO_EMAIL = "biohub-lab.app"
PAPEIS = ("membro", "admin")
TAMANHO_MATRICULA = 12
TAMANHO_MIN_SENHA = 6
TAMANHO_MAX_SENHA = 32
TAMANHO_MAX_NOME = 80

BUCKET_FOTOS = "fotos-posts"
TIPOS_POST = ("noticia", "encontro", "artigo")
MAX_TITULO = 120
MAX_TEXTO = 5000
MAX_CURTO = 120
MAX_LINK = 500
PADRAO_FOTO = re.compile(
    r"^[A-Za-z0-9_-]{1,128}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$"
)
SELECT_POST = "*, autor:usuarios(nome)"
#? FOTO NAO PASSA POR AQUI (VAI DIRETO PRO STORAGE), SO TEXTO
app.config["MAX_CONTENT_LENGTH"] = 64 * 1024


_supabase_publico = None
_supabase_admin = None


def get_supabase():
    global _supabase_publico
    if _supabase_publico is None:
        url, chave = os.getenv("SUPABASE_URL"), os.getenv("SUPABASE_KEY")
        if not url or not chave:
            raise RuntimeError("Faltam SUPABASE_URL e/ou SUPABASE_KEY nas variáveis de ambiente")
        _supabase_publico = create_client(url.strip(), chave.strip())
    return _supabase_publico


#! CHAVE SECRETA: SO NO BACKEND, NUNCA NO FRONT
def get_supabase_admin():
    global _supabase_admin
    if _supabase_admin is None:
        url, chave = os.getenv("SUPABASE_URL"), os.getenv("SUPABASE_SECRET_KEY")
        if not url or not chave:
            raise RuntimeError("Faltam SUPABASE_URL e/ou SUPABASE_SECRET_KEY nas variáveis de ambiente")
        _supabase_admin = create_client(url.strip(), chave.strip())
    return _supabase_admin


def iniciar_firebase():
    if firebase_admin._apps:
        return
    bruto = (os.getenv("FIREBASE_SERVICE_ACCOUNT") or "").strip()
    if not bruto:
        raise RuntimeError("Falta FIREBASE_SERVICE_ACCOUNT nas variáveis de ambiente")
    if len(bruto) >= 2 and bruto[0] == bruto[-1] and bruto[0] in "'\"":
        bruto = bruto[1:-1].strip()
    if bruto.startswith("{"):

        cred = credentials.Certificate(json.loads(bruto, strict=False))
    else:
        cred = credentials.Certificate(bruto)
    firebase_admin.initialize_app(cred)


class ErroApi(Exception):
    def __init__(self, mensagem, status=400, codigo=None):
        super().__init__(mensagem)
        self.mensagem = mensagem
        self.status = status
        self.codigo = codigo


@app.errorhandler(ErroApi)
def tratar_erro_api(erro):
    return jsonify(mensagem=erro.mensagem, codigo=erro.codigo), erro.status


@app.errorhandler(RuntimeError)
def tratar_config_faltando(erro):
    return jsonify(mensagem=str(erro), codigo="CONFIG"), 500


@app.errorhandler(Exception)
def tratar_erro_inesperado(erro):
    if isinstance(erro, HTTPException):
        return jsonify(mensagem=erro.description, codigo="HTTP"), erro.code
    app.logger.exception("Erro inesperado")
    resposta = {"mensagem": "Erro interno do servidor.", "codigo": "INTERNO"}
    if os.getenv("API_DEBUG") == "1":
        resposta["detalhe"] = f"{type(erro).__name__}: {str(erro)[:300]}"
    return jsonify(resposta), 500


#? CONFERE O TOKEN NO FIREBASE E DEPOIS SE A PESSOA ESTA ATIVA NA TABELA DOS USUARIOS
def identificar_usuario():
    cabecalho = request.headers.get("Authorization", "")
    if not cabecalho.startswith("Bearer ") or not cabecalho[7:].strip():
        raise ErroApi("Faça login para continuar.", 401, "SEM_TOKEN")
    token = cabecalho[7:].strip()

    iniciar_firebase()
    try:
        dados = firebase_auth.verify_id_token(token, check_revoked=True)
    except (firebase_auth.RevokedIdTokenError, firebase_auth.UserDisabledError):
        raise ErroApi("Seu acesso foi desativado. Entre em contato com a liga.", 403, "REVOGADO")
    except (firebase_auth.InvalidIdTokenError, ValueError):
        raise ErroApi("Sessão inválida ou expirada. Entre de novo.", 401, "TOKEN_INVALIDO")
    except firebase_auth.CertificateFetchError:
        raise ErroApi("Não consegui falar com o Firebase agora. Tente de novo.", 503, "FIREBASE_FORA")

    resposta = (
        get_supabase_admin().table("usuarios").select("*").eq("uid", dados["uid"]).limit(1).execute()
    )
    if not resposta.data:
        raise ErroApi("Sua conta não está cadastrada na liga. Entre em contato com a liga.", 403, "SEM_CADASTRO")
    usuario = resposta.data[0]
    if not usuario.get("ativo"):
        raise ErroApi("Seu acesso foi desativado. Entre em contato com a liga.", 403, "REVOGADO")
    return usuario


def exige_login(funcao):
    @wraps(funcao)
    def embrulho(*args, **kwargs):
        g.usuario = identificar_usuario()
        return funcao(*args, **kwargs)
    return embrulho


def exige_admin(funcao):
    @wraps(funcao)
    def embrulho(*args, **kwargs):
        g.usuario = identificar_usuario()
        if g.usuario.get("papel") != "admin":
            raise ErroApi("Só administradores da liga podem fazer isso.", 403, "SEM_PERMISSAO")
        return funcao(*args, **kwargs)
    return embrulho


def mostrar(usuario):
    return {k: usuario.get(k) for k in ("uid", "matricula", "nome", "papel", "ativo")}


def normalizar_matricula(valor):
    matricula = re.sub(r"\s+", "", str(valor or ""))
    if not re.fullmatch(rf"[0-9]{{{TAMANHO_MATRICULA}}}", matricula):
        raise ErroApi(f"A matrícula precisa ter exatamente {TAMANHO_MATRICULA} números.", 400)
    return matricula


def validar_senha(valor):
    senha = valor if isinstance(valor, str) else ""
    if not TAMANHO_MIN_SENHA <= len(senha) <= TAMANHO_MAX_SENHA:
        raise ErroApi(f"A senha precisa ter de {TAMANHO_MIN_SENHA} a {TAMANHO_MAX_SENHA} caracteres.", 400)
    return senha


def corpo_json():
    dados = request.get_json(silent=True)
    if not isinstance(dados, dict):
        raise ErroApi("JSON inválido.", 400)
    return dados


@app.route("/api")
def home():
    return jsonify(mensagem="Bem vindo a API da LAB")

#? ESSA ROTA E FEITA  PARA TESTES DO FUNCIONAMENTO DA API
@app.route("/api/health")
def health():
    return jsonify(status="ok")


#! PING DO MONITOR: CONSULTA DE VERDADE PRO SUPABASE NAO PAUSAR
@app.get("/api/ping")
def ping():
    try:
        get_supabase().table("posts").select("id").limit(1).execute()
        status, codigo = "ok", 200
    except Exception:
        app.logger.exception("Ping falhou")
        status, codigo = "erro", 500
    return jsonify(status=status), codigo, {"Cache-Control": "no-store"}


def url_foto(caminho):
    if not caminho:
        return None
    base = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
    return f"{base}/storage/v1/object/public/{BUCKET_FOTOS}/{caminho}"


def mostrar_post(linha):
    autor = linha.get("autor") or {}
    return {
        "id": linha["id"],
        "tipo": linha["tipo"],
        "titulo": linha["titulo"],
        "texto": linha["texto"],
        "data_evento": linha.get("data_evento"),
        "local": linha.get("local"),
        "link_externo": linha.get("link_externo"),
        "aluno_autor": linha.get("aluno_autor"),
        "orientador": linha.get("orientador"),
        "foto_url": url_foto(linha.get("foto_path")),
        "autor_uid": linha["autor_uid"],
        "autor_nome": autor.get("nome"),
        "criado_em": linha["criado_em"],
        "atualizado_em": linha["atualizado_em"],
    }


def campo_texto(dados, nome, rotulo, maximo):
    valor = dados.get(nome)
    valor = valor.strip() if isinstance(valor, str) else ""
    if not valor:
        raise ErroApi(f"Preencha {rotulo}.", 400)
    if len(valor) > maximo:
        raise ErroApi(f"{rotulo[0].upper() + rotulo[1:]} pode ter no máximo {maximo} caracteres.", 400)
    return valor


def campo_data(valor):
    try:
        if not isinstance(valor, str) or len(valor) != 10:
            raise ValueError
        return date.fromisoformat(valor).isoformat()
    except ValueError:
        raise ErroApi("Informe uma data válida.", 400)


#? DEVOLVE SO OS CAMPOS QUE O TIPO USA. O QUE NAO E DO TIPO FICA None
def validar_post(dados, tipo, uid, foto_atual=None):
    campos = {
        "titulo": campo_texto(dados, "titulo", "o título", MAX_TITULO),
        "texto": campo_texto(dados, "texto", "o texto", MAX_TEXTO),
        "data_evento": None,
        "local": None,
        "link_externo": None,
        "aluno_autor": None,
        "orientador": None,
        "foto_path": None,
    }

    if tipo in ("noticia", "encontro"):
        campos["data_evento"] = campo_data(dados.get("data_evento"))
        if tipo == "encontro":
            campos["local"] = campo_texto(dados, "local", "o local", MAX_CURTO)

        novo = dados.get("foto_path")
        if novo in (None, ""):
            caminho = foto_atual
        else:
            #! FOTO NOVA TEM QUE SER DO PROPRIO USUARIO (PASTA = UID DELE)
            if novo != foto_atual and not (
                isinstance(novo, str) and PADRAO_FOTO.match(novo) and novo.startswith(uid + "/")
            ):
                raise ErroApi("Foto inválida. Envie a foto de novo.", 400)
            caminho = novo
        if not caminho:
            raise ErroApi("Escolha uma foto.", 400)
        campos["foto_path"] = caminho
    else:
        if dados.get("foto_path"):
            raise ErroApi("Artigo não leva foto.", 400)
        link = campo_texto(dados, "link_externo", "o link do artigo", MAX_LINK)
        if not re.fullmatch(r"https?://\S+", link, re.IGNORECASE):
            raise ErroApi("O link precisa começar com http:// ou https://.", 400)
        campos["link_externo"] = link
        campos["aluno_autor"] = campo_texto(dados, "aluno_autor", "o nome do aluno autor", MAX_CURTO)
        campos["orientador"] = campo_texto(dados, "orientador", "o nome do orientador", MAX_CURTO)

    return campos


def buscar_post(post_id):
    resposta = (
        get_supabase_admin().table("posts").select(SELECT_POST).eq("id", str(post_id)).limit(1).execute()
    )
    if not resposta.data:
        raise ErroApi("Postagem não encontrada.", 404)
    return resposta.data[0]


#? MEMBRO MEXE SO NO PROPRIO POST. ADMIN MEXE EM QUALQUER UM
def exige_dono_ou_admin(post, usuario):
    if usuario.get("papel") != "admin" and post["autor_uid"] != usuario["uid"]:
        raise ErroApi("Você só pode mexer nas suas próprias postagens.", 403, "SEM_PERMISSAO")


def apagar_foto(caminho):
    if not caminho:
        return
    try:
        get_supabase_admin().storage.from_(BUCKET_FOTOS).remove([caminho])
    except Exception:
        app.logger.exception("Falha ao apagar a foto %s", caminho)


@app.get("/api/posts")
def listar_posts():
    tipo = request.args.get("tipo")
    consulta = get_supabase_admin().table("posts").select(SELECT_POST)
    if tipo:
        if tipo not in TIPOS_POST:
            raise ErroApi("Tipo inválido.", 400)
        consulta = consulta.eq("tipo", tipo)
    resposta = consulta.order("criado_em", desc=True).limit(200).execute()
    return jsonify([mostrar_post(linha) for linha in resposta.data])


#? PAGINA DE LEITURA: UM POST SO, PUBLICO COMO A LISTA. O uuid NAO CASA COM /foto-url
@app.get("/api/posts/<uuid:post_id>")
def ver_post(post_id):
    return jsonify(mostrar_post(buscar_post(post_id)))


#? O CELULAR MANDA A FOTO DIRETO PRO STORAGE COM ESSE LINK. NAO PASSA PELA VERCEL
@app.post("/api/posts/foto-url")
@exige_login
def pedir_envio_foto():
    caminho = f"{g.usuario['uid']}/{uuid.uuid4()}.jpg"
    try:
        envio = get_supabase_admin().storage.from_(BUCKET_FOTOS).create_signed_upload_url(caminho)
    except Exception:
        app.logger.exception("Falha ao criar o link de envio da foto")
        raise ErroApi("Não consegui preparar o envio da foto. Tente de novo.", 502)
    return jsonify(path=caminho, signed_url=envio["signed_url"])


@app.post("/api/posts")
@exige_login
def criar_post():
    dados = corpo_json()
    tipo = dados.get("tipo")
    if tipo not in TIPOS_POST:
        raise ErroApi("Escolha o tipo da postagem.", 400)

    novo = validar_post(dados, tipo, g.usuario["uid"])
    novo["tipo"] = tipo
    novo["autor_uid"] = g.usuario["uid"]
    try:
        resposta = get_supabase_admin().table("posts").insert(novo).execute()
    except Exception:
        app.logger.exception("Falha ao salvar a postagem")
        raise ErroApi("Não consegui salvar a postagem. Tente de novo.", 502)

    linha = resposta.data[0]
    linha["autor"] = {"nome": g.usuario["nome"]}
    return jsonify(mostrar_post(linha)), 201


@app.patch("/api/posts/<uuid:post_id>")
@exige_login
def editar_post(post_id):
    post = buscar_post(post_id)
    exige_dono_ou_admin(post, g.usuario)

    dados = corpo_json()
    #? TIPO NAO MUDA DEPOIS DE CRIADO (CADA TIPO TEM CAMPOS DIFERENTES)
    if dados.get("tipo", post["tipo"]) != post["tipo"]:
        raise ErroApi("Não dá para mudar o tipo de uma postagem. Crie outra.", 400)

    campos = validar_post(dados, post["tipo"], g.usuario["uid"], post.get("foto_path"))
    campos["atualizado_em"] = datetime.now(timezone.utc).isoformat()
    try:
        get_supabase_admin().table("posts").update(campos).eq("id", str(post_id)).execute()
    except Exception:
        app.logger.exception("Falha ao editar a postagem")
        raise ErroApi("Não consegui salvar as mudanças. Tente de novo.", 502)

    #? FOTO TROCADA: APAGA A ANTIGA PRA NAO GASTAR ESPACO
    if post.get("foto_path") and post["foto_path"] != campos["foto_path"]:
        apagar_foto(post["foto_path"])
    return jsonify(mostrar_post(buscar_post(post_id)))


@app.delete("/api/posts/<uuid:post_id>")
@exige_login
def excluir_post(post_id):
    post = buscar_post(post_id)
    exige_dono_ou_admin(post, g.usuario)
    try:
        get_supabase_admin().table("posts").delete().eq("id", str(post_id)).execute()
    except Exception:
        app.logger.exception("Falha ao excluir a postagem")
        raise ErroApi("Não consegui excluir a postagem. Tente de novo.", 502)
    #? LINHA PRIMEIRO, FOTO DEPOIS: SE A FOTO FALHAR, SOBRA UM ARQUIVO E NAO UM POST QUEBRADO
    apagar_foto(post.get("foto_path"))
    return "", 204


@app.get("/api/me")
@exige_login
def quem_sou_eu():
    return jsonify(mostrar(g.usuario))


@app.get("/api/admin/usuarios")
@exige_admin
def listar_usuarios():
    resposta = get_supabase_admin().table("usuarios").select("*").order("nome").execute()
    return jsonify([mostrar(u) for u in resposta.data])


@app.post("/api/admin/usuarios")
@exige_admin
def criar_usuario():
    dados = corpo_json()
    matricula = normalizar_matricula(dados.get("matricula"))
    nome = str(dados.get("nome") or "").strip()
    senha = validar_senha(dados.get("senha"))
    papel = dados.get("papel", "membro")
    if not nome:
        raise ErroApi("Informe o nome do membro.", 400)
    if len(nome) > TAMANHO_MAX_NOME:
        raise ErroApi(f"O nome pode ter no máximo {TAMANHO_MAX_NOME} caracteres.", 400)
    if papel not in PAPEIS:
        raise ErroApi("Papel inválido: use 'membro' ou 'admin'.", 400)

    banco = get_supabase_admin()
    if banco.table("usuarios").select("uid").eq("matricula", matricula).limit(1).execute().data:
        raise ErroApi("Já existe um membro com essa matrícula.", 409)

    iniciar_firebase()
    try:
        conta = firebase_auth.create_user(
            email=f"{matricula}@{DOMINIO_EMAIL}", password=senha, display_name=nome
        )
    except firebase_auth.EmailAlreadyExistsError:
        raise ErroApi(
            "Essa matrícula já tem login criado, mas não está na lista de membros. "
            "Fale com quem administra o sistema.", 409)

    novo = {"uid": conta.uid, "matricula": matricula, "nome": nome, "papel": papel, "ativo": True}
    try:
        banco.table("usuarios").insert(novo).execute()
    except Exception:
        #? SE O BANCO FALHAR, DESFAZ A CONTA NO FIREBASE
        firebase_auth.delete_user(conta.uid)
        raise ErroApi("Não consegui salvar o membro no banco. Nada foi criado, tente de novo.", 502)
    return jsonify(mostrar(novo)), 201


@app.patch("/api/admin/usuarios/<uid>/ativo")
@exige_admin
def mudar_ativo(uid):
    ativo = corpo_json().get("ativo")
    if not isinstance(ativo, bool):
        raise ErroApi("Informe ativo: true ou false.", 400)
    if uid == g.usuario["uid"] and not ativo:
        raise ErroApi("Você não pode desativar a si mesmo.", 409)

    resposta = get_supabase_admin().table("usuarios").update({"ativo": ativo}).eq("uid", uid).execute()
    if not resposta.data:
        raise ErroApi("Membro não encontrado.", 404)


    iniciar_firebase()
    try:
        #? DESATIVA NO FIREBASE TAMBEM E DERRUBA AS SESSOES ABERTAS
        firebase_auth.update_user(uid, disabled=not ativo)
        if not ativo:
            firebase_auth.revoke_refresh_tokens(uid)
    except firebase_auth.UserNotFoundError:
        pass
    return jsonify(mostrar(resposta.data[0]))


@app.post("/api/admin/usuarios/<uid>/senha")
@exige_admin
def redefinir_senha(uid):
    senha = validar_senha(corpo_json().get("senha"))
    if not get_supabase_admin().table("usuarios").select("uid").eq("uid", uid).limit(1).execute().data:
        raise ErroApi("Membro não encontrado.", 404)
    iniciar_firebase()
    try:
        firebase_auth.update_user(uid, password=senha)
        firebase_auth.revoke_refresh_tokens(uid)
    except firebase_auth.UserNotFoundError:
        raise ErroApi("Esse membro não tem login no Firebase.", 404)
    return jsonify(mensagem="Senha redefinida.")


#? ROTA SODE NUMEROS, NADA DE DADOS DOS ALUNOS. CHAVE ADMIN PRA CONTAR SEM DEPENDER DE RLS
@app.get("/api/estatisticas")
def estatisticas():
    banco = get_supabase_admin()
    noticias = banco.table("posts").select("id", count="exact").eq("tipo", "noticia").limit(1).execute()
    alunos = banco.table("usuarios").select("uid", count="exact").eq("ativo", True).limit(1).execute()
    encontros = banco.table("posts").select("id", count="exact").eq("tipo", "encontro").limit(1).execute()
    artigos = banco.table("posts").select("id", count="exact").eq("tipo","artigo").limit(1).execute()
    resposta = jsonify(noticias=noticias.count, alunos=alunos.count, encontros=encontros.count, artigos=artigos.count )
    resposta.headers["Cache-Control"] = "no-store"
    return resposta


if __name__ == "__main__":
    app.run(debug=True)
