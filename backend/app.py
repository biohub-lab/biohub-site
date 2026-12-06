import json
import os
import re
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
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024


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


#? CONFERE O TOKEN NO FIREBASE E DEPOIS SE A PESSOA ESTA ATIVA NA TABELA usuarios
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


@app.route("/api/health")
def health():
    return jsonify(status="ok")


@app.route("/api/posts")
def listar_posts():
    try:
        resposta = get_supabase().table("posts").select("*").execute()
    except RuntimeError as erro:
        return jsonify(erro=str(erro)), 500
    except Exception as erro:
        return jsonify(erro="Falha ao consultar o Supabase", detalhe=str(erro)), 502
    return jsonify(resposta.data)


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


if __name__ == "__main__":
    app.run(debug=True)
