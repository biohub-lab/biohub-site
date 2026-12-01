import { chamarApi, ApiErro } from "./api.js";

//? TODA CONVERSA COM O BACKEND DO PAINEL FICA AQUI. O painel.js SO CHAMA ESSAS FUNCOES
export const servidor = {
    eu() {
        return chamarApi("/api/me");
    },

    listarPostagens() {
        return chamarApi("/api/posts");
    },

    //? PEDE UM LINK AO FLASK E MANDA A FOTO DIRETO PRO STORAGE. aoProgredir RECEBE 0 A 1
    async enviarFoto(blob, aoProgredir) {
        const { path, signed_url } = await chamarApi("/api/posts/foto-url", { metodo: "POST" });

        await new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open("PUT", signed_url);
            xhr.upload.onprogress = (e) => {
                if (e.lengthComputable) aoProgredir(e.loaded / e.total);
            };
            xhr.onload = () => {
                if (xhr.status >= 200 && xhr.status < 300) resolve();
                else reject(new ApiErro("Não consegui enviar a foto (HTTP " + xhr.status + ").", xhr.status, "FOTO"));
            };
            xhr.onerror = () => reject(new ApiErro("Não foi possível enviar a foto. Confira a internet.", 0, "REDE"));

            //! MESMO FORMATO QUE O SDK DO SUPABASE USA NO UPLOAD ASSINADO (CAMPO COM NOME VAZIO)
            const corpo = new FormData();
            corpo.append("cacheControl", "3600");
            corpo.append("", blob, "foto.jpg");
            xhr.send(corpo);
        });
        return path;
    },

    criar(dados) {
        return chamarApi("/api/posts", { metodo: "POST", corpo: dados });
    },

    editar(id, dados) {
        return chamarApi("/api/posts/" + id, { metodo: "PATCH", corpo: dados });
    },

    excluir(id) {
        return chamarApi("/api/posts/" + id, { metodo: "DELETE" });
    },
};
