/**
 * Sistema Web de Adoção de Animais
 * Camada de integração com a API REST FastAPI (http://127.0.0.1:8000)
 * Implementado exclusivamente com JavaScript nativo (Vanilla JS), async/await e Fetch API.
 */

const API_BASE_URL = "http://127.0.0.1:8000";
const MENSAGEM_ERRO_CONEXAO =
    "Não foi possível conectar ao servidor. Verifique se a API está em execução em http://127.0.0.1:8000.";

const JSON_HEADERS = {
    "Content-Type": "application/json",
};

// Estado local da aplicação para filtros e controle de edição/exclusão
let animaisCache = [];
let animalIdParaExcluir = null;

// ============================================================================
// Referências do DOM
// ============================================================================
const mensagemContainer = document.getElementById("mensagem-container");

// Formulário de cadastro e edição de animal
const formAnimal = document.getElementById("form-animal");
const inputAnimalId = document.getElementById("animal-id");
const inputNome = document.getElementById("nome");
const inputEspecie = document.getElementById("especie");
const inputRaca = document.getElementById("raca");
const inputIdade = document.getElementById("idade");
const selectPorte = document.getElementById("porte");
const tituloFormAnimal = document.getElementById("titulo-form-animal");
const badgeModoFormulario = document.getElementById("modo-formulario");
const btnSalvar = document.getElementById("btn-salvar");
const btnCancelar = document.getElementById("btn-cancelar");

// Listagem e filtros de animais
const listaAnimaisContainer = document.getElementById("lista-animais");
const inputBuscaAnimal = document.getElementById("busca-animal");
const selectFiltroStatus = document.getElementById("filtro-status");
const btnAtualizarAnimais = document.getElementById("btn-atualizar-animais");

// Formulário e listagem de adoções
const formAdocao = document.getElementById("form-adocao");
const selectAnimalAdocao = document.getElementById("id-animal-adocao");
const btnAdotar = document.getElementById("btn-adotar");
const inputNomeAdotante = document.getElementById("nome-adotante");
const inputTelefoneAdotante = document.getElementById("telefone-adotante");
const inputEmailAdotante = document.getElementById("email-adotante");
const listaAdocoesBody = document.getElementById("lista-adocoes");
const btnAtualizarAdocoes = document.getElementById("btn-atualizar-adocoes");

// Modal de Detalhes
const modalDetalhes = document.getElementById("modal-detalhes");
const conteudoDetalhes = document.getElementById("conteudo-detalhes");
const btnFecharDetalhes = document.getElementById("btn-fechar-detalhes");
const btnOkDetalhes = document.getElementById("btn-ok-detalhes");

// Modal de Confirmação de Exclusão
const modalConfirmacao = document.getElementById("modal-confirmacao");
const textoConfirmacao = document.getElementById("texto-confirmacao");
const btnFecharConfirmacao = document.getElementById("btn-fechar-confirmacao");
const btnCancelarExclusao = document.getElementById("btn-cancelar-exclusao");
const btnConfirmarExclusao = document.getElementById("btn-confirmar-exclusao");

// ============================================================================
// Utilitários de Interface e Tratamento de Erros
// ============================================================================

/**
 * Exibe uma mensagem de feedback no banner #mensagem-container.
 * @param {string} texto - Conteúdo da mensagem.
 * @param {"sucesso" | "erro"} tipo - Tipo visual do alerta.
 */
function exibirMensagem(texto, tipo = "sucesso") {
    mensagemContainer.textContent = texto;
    mensagemContainer.classList.remove("sucesso", "erro", "mensagem-sucesso", "mensagem-erro");

    if (tipo === "sucesso") {
        mensagemContainer.classList.add("sucesso", "mensagem-sucesso");
    } else {
        mensagemContainer.classList.add("erro", "mensagem-erro");
    }

    mensagemContainer.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

/**
 * Escapa caracteres especiais HTML para evitar injeção de marcação no DOM.
 * @param {string|number} valor
 * @returns {string}
 */
function escaparHtml(valor) {
    return String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

/**
 * Extrai mensagem de erro legível do corpo JSON retornado pela FastAPI.
 * @param {Response} response
 * @param {string} mensagemPadrao
 * @returns {Promise<string>}
 */
async function extrairMensagemErroApi(response, mensagemPadrao) {
    try {
        const data = await response.json();
        if (typeof data?.detail === "string") {
            return data.detail;
        }
        if (Array.isArray(data?.detail) && data.detail.length > 0) {
            return data.detail.map((item) => item.msg).join(" | ");
        }
        if (typeof data?.mensagem === "string") {
            return data.mensagem;
        }
    } catch {
        // Ignora erro ao tentar ler JSON de respostas sem corpo
    }
    return mensagemPadrao;
}

/**
 * Identifica se a exceção capturada corresponde a falha de rede / API offline.
 * @param {unknown} error
 * @returns {boolean}
 */
function isErroDeConexao(error) {
    return error instanceof TypeError;
}

/**
 * Trata exceções das chamadas assíncronas e exibe o alerta adequado ao usuário.
 * @param {unknown} error
 */
function tratarExcecaoRequisicao(error) {
    if (isErroDeConexao(error)) {
        exibirMensagem(MENSAGEM_ERRO_CONEXAO, "erro");
        return;
    }
    exibirMensagem(error?.message || "Ocorreu um erro inesperado na comunicação com a API.", "erro");
}

// ============================================================================
// 1. Listar Animais (GET /animais)
// ============================================================================

/**
 * Busca todos os animais cadastrados na API e atualiza os cards e o select de adoção.
 */
async function listarAnimais() {
    try {
        const response = await fetch(`${API_BASE_URL}/animais`, {
            method: "GET",
            headers: { Accept: "application/json" },
        });

        if (!response.ok) {
            const detalhe = await extrairMensagemErroApi(
                response,
                `Erro ao carregar animais (HTTP ${response.status}).`
            );
            throw new Error(detalhe);
        }

        const animais = await response.json();
        animaisCache = Array.isArray(animais) ? animais : [];

        aplicarFiltrosERenderizar();
        atualizarSelectAnimaisDisponiveis(animaisCache);
    } catch (error) {
        tratarExcecaoRequisicao(error);
    }
}

/**
 * Filtra o cache local por termo de busca e status e renderiza os cards no DOM.
 */
function aplicarFiltrosERenderizar() {
    const termo = (inputBuscaAnimal?.value || "").trim().toLowerCase();
    const statusSelecionado = selectFiltroStatus?.value || "todos";

    const filtrados = animaisCache.filter((animal) => {
        const correspondeTermo =
            !termo ||
            String(animal.nome || "").toLowerCase().includes(termo) ||
            String(animal.especie || "").toLowerCase().includes(termo) ||
            String(animal.raca || "").toLowerCase().includes(termo);

        const correspondeStatus =
            statusSelecionado === "todos" || animal.status === statusSelecionado;

        return correspondeTermo && correspondeStatus;
    });

    renderizarCardsAnimais(filtrados);
}

/**
 * Renderiza a lista de cards de animais ou o estado de lista vazia no DOM.
 * @param {Array<Object>} animais
 */
function renderizarCardsAnimais(animais) {
    listaAnimaisContainer.innerHTML = "";

    if (!Array.isArray(animais) || animais.length === 0) {
        const vazio = document.createElement("p");
        vazio.className = "empty-state";
        vazio.textContent = "Nenhum animal encontrado para exibição.";
        listaAnimaisContainer.appendChild(vazio);
        return;
    }

    animais.forEach((animal) => {
        const card = document.createElement("article");
        card.className = "animal-card";
        card.dataset.id = animal.id;

        const isDisponivel = (animal.status || "Disponível") === "Disponível";
        const badgeClass = isDisponivel ? "badge-disponivel" : "badge-adotado";
        const statusTexto = animal.status || "Disponível";

        card.innerHTML = `
            <div class="animal-card-header">
                <div>
                    <h3 class="animal-card-title">${escaparHtml(animal.nome)}</h3>
                    <span class="animal-card-id">ID #${escaparHtml(animal.id)}</span>
                </div>
                <span class="badge ${badgeClass}">${escaparHtml(statusTexto)}</span>
            </div>

            <div class="animal-card-info">
                <div class="animal-info-item">
                    <span class="animal-info-label">Espécie</span>
                    <span class="animal-info-value">${escaparHtml(animal.especie)}</span>
                </div>
                <div class="animal-info-item">
                    <span class="animal-info-label">Raça</span>
                    <span class="animal-info-value">${escaparHtml(animal.raca)}</span>
                </div>
                <div class="animal-info-item">
                    <span class="animal-info-label">Idade</span>
                    <span class="animal-info-value">${escaparHtml(animal.idade)} ano(s)</span>
                </div>
                <div class="animal-info-item">
                    <span class="animal-info-label">Porte</span>
                    <span class="animal-info-value">${escaparHtml(animal.porte)}</span>
                </div>
            </div>

            <div class="animal-card-actions">
                <button type="button" class="btn btn-outline btn-sm btn-detalhes" data-id="${escaparHtml(animal.id)}">
                    Detalhes
                </button>
                <button type="button" class="btn btn-secondary btn-sm btn-editar" data-id="${escaparHtml(animal.id)}">
                    Editar
                </button>
                <button type="button" class="btn btn-danger btn-sm btn-excluir" data-id="${escaparHtml(animal.id)}" data-nome="${escaparHtml(animal.nome)}">
                    Excluir
                </button>
            </div>
        `;

        listaAnimaisContainer.appendChild(card);
    });
}

/**
 * Atualiza o <select> do formulário de adoção apenas com animais disponíveis.
 * @param {Array<Object>} animais
 */
function atualizarSelectAnimaisDisponiveis(animais) {
    if (!selectAnimalAdocao) return;

    const valorAtual = selectAnimalAdocao.value;
    selectAnimalAdocao.innerHTML = `<option value="" disabled selected>Selecione um animal disponível</option>`;

    const disponiveis = animais.filter((animal) => (animal.status || "Disponível") === "Disponível");

    disponiveis.forEach((animal) => {
        const option = document.createElement("option");
        option.value = animal.id;
        option.textContent = `#${animal.id} - ${animal.nome} (${animal.especie} / ${animal.porte})`;
        selectAnimalAdocao.appendChild(option);
    });

    if (valorAtual && disponiveis.some((a) => String(a.id) === String(valorAtual))) {
        selectAnimalAdocao.value = valorAtual;
    }
}

// ============================================================================
// 2 e 4. Cadastrar (POST /animais) e Alterar Animal (PUT /animais/{animal_id})
// ============================================================================

/**
 * Alterna o formulário principal para o modo de criação (padrão).
 */
function resetarFormularioAnimal() {
    formAnimal.reset();
    inputAnimalId.value = "";
    tituloFormAnimal.textContent = "Cadastrar Animal";
    badgeModoFormulario.textContent = "Novo Cadastro";
    btnSalvar.textContent = "Salvar Animal";
    btnCancelar.hidden = true;
}

/**
 * Preenche o formulário principal com os dados do animal selecionado e ativa o modo de edição.
 * @param {Object} animal
 */
function ativarModoEdicao(animal) {
    inputAnimalId.value = animal.id;
    inputNome.value = animal.nome ?? "";
    inputEspecie.value = animal.especie ?? "";
    inputRaca.value = animal.raca ?? "";
    inputIdade.value = animal.idade ?? "";
    selectPorte.value = animal.porte ?? "";

    tituloFormAnimal.textContent = `Editar Animal #${animal.id}`;
    badgeModoFormulario.textContent = "Modo de Edição";
    btnSalvar.textContent = "Atualizar Animal";
    btnCancelar.hidden = false;

    formAnimal.scrollIntoView({ behavior: "smooth", block: "center" });
    inputNome.focus();
}

/**
 * Coleta e valida os dados do formulário de animal.
 * @returns {{nome: string, especie: string, raca: string, idade: number, porte: string} | null}
 */
function obterDadosFormularioAnimal() {
    const nome = inputNome.value.trim();
    const especie = inputEspecie.value.trim();
    const raca = inputRaca.value.trim();
    const idadeTexto = inputIdade.value.trim();
    const porte = selectPorte.value;

    if (!nome || !especie || !raca || idadeTexto === "" || !porte) {
        exibirMensagem("Preencha todos os campos obrigatórios do animal antes de salvar.", "erro");
        return null;
    }

    const idade = Number.parseInt(idadeTexto, 10);
    if (Number.isNaN(idade) || idade < 0) {
        exibirMensagem("Informe uma idade válida (número inteiro maior ou igual a zero).", "erro");
        return null;
    }

    return { nome, especie, raca, idade, porte };
}

/**
 * Envia requisição POST para cadastrar um novo animal.
 * @param {Object} payload
 */
async function cadastrarAnimal(payload) {
    const response = await fetch(`${API_BASE_URL}/animais`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const detalhe = await extrairMensagemErroApi(
            response,
            `Não foi possível cadastrar o animal (HTTP ${response.status}).`
        );
        throw new Error(detalhe);
    }

    const criado = await response.json();
    resetarFormularioAnimal();
    await listarAnimais();
    exibirMensagem(`Animal "${criado.nome || payload.nome}" cadastrado com sucesso!`, "sucesso");
}

/**
 * Envia requisição PUT para atualizar os dados de um animal existente.
 * @param {string|number} animalId
 * @param {Object} payload
 */
async function atualizarAnimal(animalId, payload) {
    const response = await fetch(`${API_BASE_URL}/animais/${animalId}`, {
        method: "PUT",
        headers: JSON_HEADERS,
        body: JSON.stringify(payload),
    });

    if (response.status === 404) {
        throw new Error("Animal não encontrado.");
    }

    if (!response.ok) {
        const detalhe = await extrairMensagemErroApi(
            response,
            `Não foi possível atualizar o animal (HTTP ${response.status}).`
        );
        throw new Error(detalhe);
    }

    const atualizado = await response.json();
    resetarFormularioAnimal();
    await listarAnimais();
    exibirMensagem(`Animal "${atualizado.nome || payload.nome}" atualizado com sucesso!`, "sucesso");
}

/**
 * Manipula o submit do formulário #form-animal decidindo entre POST e PUT.
 * @param {SubmitEvent} event
 */
async function aoSubmeterFormularioAnimal(event) {
    event.preventDefault();

    const payload = obterDadosFormularioAnimal();
    if (!payload) return;

    const animalId = inputAnimalId.value.trim();

    try {
        btnSalvar.disabled = true;
        if (animalId) {
            await atualizarAnimal(animalId, payload);
        } else {
            await cadastrarAnimal(payload);
        }
    } catch (error) {
        tratarExcecaoRequisicao(error);
    } finally {
        btnSalvar.disabled = false;
    }
}

// ============================================================================
// 3. Consultar Animal por ID (GET /animais/{animal_id}) e Modal de Detalhes
// ============================================================================

/**
 * Consulta um animal específico pelo ID na API.
 * @param {string|number} animalId
 * @returns {Promise<Object>}
 */
async function buscarAnimalPorId(animalId) {
    const response = await fetch(`${API_BASE_URL}/animais/${animalId}`, {
        method: "GET",
        headers: { Accept: "application/json" },
    });

    if (response.status === 404) {
        throw new Error("Animal não encontrado.");
    }

    if (!response.ok) {
        const detalhe = await extrairMensagemErroApi(
            response,
            `Erro ao consultar animal (HTTP ${response.status}).`
        );
        throw new Error(detalhe);
    }

    return response.json();
}

/**
 * Busca os detalhes do animal na API e abre o modal de detalhes.
 * @param {string|number} animalId
 */
async function abrirModalDetalhes(animalId) {
    try {
        const animal = await buscarAnimalPorId(animalId);
        const isDisponivel = (animal.status || "Disponível") === "Disponível";
        const badgeClass = isDisponivel ? "badge-disponivel" : "badge-adotado";

        conteudoDetalhes.innerHTML = `
            <div class="detalhes-lista">
                <div class="detalhe-item">
                    <span class="animal-info-label">ID</span>
                    <div class="animal-info-value">#${escaparHtml(animal.id)}</div>
                </div>
                <div class="detalhe-item">
                    <span class="animal-info-label">Status</span>
                    <div><span class="badge ${badgeClass}">${escaparHtml(animal.status || "Disponível")}</span></div>
                </div>
                <div class="detalhe-item detalhe-item-full">
                    <span class="animal-info-label">Nome</span>
                    <div class="animal-info-value">${escaparHtml(animal.nome)}</div>
                </div>
                <div class="detalhe-item">
                    <span class="animal-info-label">Espécie</span>
                    <div class="animal-info-value">${escaparHtml(animal.especie)}</div>
                </div>
                <div class="detalhe-item">
                    <span class="animal-info-label">Raça</span>
                    <div class="animal-info-value">${escaparHtml(animal.raca)}</div>
                </div>
                <div class="detalhe-item">
                    <span class="animal-info-label">Idade</span>
                    <div class="animal-info-value">${escaparHtml(animal.idade)} ano(s)</div>
                </div>
                <div class="detalhe-item">
                    <span class="animal-info-label">Porte</span>
                    <div class="animal-info-value">${escaparHtml(animal.porte)}</div>
                </div>
            </div>
        `;

        modalDetalhes.hidden = false;
    } catch (error) {
        tratarExcecaoRequisicao(error);
    }
}

function fecharModalDetalhes() {
    modalDetalhes.hidden = true;
}

// ============================================================================
// 5. Excluir Animal (DELETE /animais/{animal_id}) e Modal de Confirmação
// ============================================================================

/**
 * Abre o modal de confirmação armazenando o ID do animal a ser removido.
 * @param {string|number} animalId
 * @param {string} nomeAnimal
 */
function abrirModalConfirmacao(animalId, nomeAnimal) {
    animalIdParaExcluir = animalId;
    textoConfirmacao.textContent = `Tem certeza de que deseja excluir "${nomeAnimal}" (ID #${animalId})? Esta ação não poderá ser desfeita.`;
    modalConfirmacao.hidden = false;
}

function fecharModalConfirmacao() {
    animalIdParaExcluir = null;
    modalConfirmacao.hidden = true;
}

/**
 * Executa a requisição DELETE após a confirmação do usuário.
 */
async function confirmarExclusaoAnimal() {
    if (!animalIdParaExcluir) return;

    const idAlvo = animalIdParaExcluir;

    try {
        btnConfirmarExclusao.disabled = true;

        const response = await fetch(`${API_BASE_URL}/animais/${idAlvo}`, {
            method: "DELETE",
            headers: { Accept: "application/json" },
        });

        if (response.status === 404) {
            throw new Error("Animal não encontrado.");
        }

        if (!response.ok) {
            const detalhe = await extrairMensagemErroApi(
                response,
                `Não foi possível excluir o animal (HTTP ${response.status}).`
            );
            throw new Error(detalhe);
        }

        if (inputAnimalId.value === String(idAlvo)) {
            resetarFormularioAnimal();
        }

        fecharModalConfirmacao();
        await listarAnimais();
        exibirMensagem(`Animal #${idAlvo} excluído com sucesso!`, "sucesso");
    } catch (error) {
        fecharModalConfirmacao();
        tratarExcecaoRequisicao(error);
    } finally {
        btnConfirmarExclusao.disabled = false;
    }
}

// ============================================================================
// Integração Complementar: Adoções (GET /adocoes e POST /adocoes)
// ============================================================================

/**
 * Carrega o histórico de adoções caso o endpoint /adocoes esteja ativo na API.
 */
async function listarAdocoes() {
    if (!listaAdocoesBody) return;

    try {
        const response = await fetch(`${API_BASE_URL}/adocoes`, {
            method: "GET",
            headers: { Accept: "application/json" },
        });


        if (!response.ok) {
            const detalhe = await extrairMensagemErroApi(
                response,
                `Erro ao carregar adoções (HTTP ${response.status}).`
            );
            throw new Error(detalhe);
        }

        const adocoes = await response.json();
        renderizarTabelaAdocoes(Array.isArray(adocoes) ? adocoes : []);
    } catch (error) {
        if (!isErroDeConexao(error)) {
            exibirMensagem(error.message, "erro");
        }
    }
}

/**
 * Renderiza as linhas da tabela de adoções realizadas.
 * @param {Array<Object>} adocoes
 */
function renderizarTabelaAdocoes(adocoes) {
    listaAdocoesBody.innerHTML = "";

    if (adocoes.length === 0) {
        listaAdocoesBody.innerHTML = `
            <tr class="empty-row">
                <td colspan="4">Nenhuma adoção registrada até o momento.</td>
            </tr>
        `;
        return;
    }

    adocoes.forEach((adocao) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>#${escaparHtml(adocao.id_animal)}</td>
            <td>${escaparHtml(adocao.nome_adotante)}</td>
            <td>${escaparHtml(adocao.telefone)}</td>
            <td>${escaparHtml(adocao.email)}</td>
        `;
        listaAdocoesBody.appendChild(tr);
    });
}

/**
 * Envia o registro de adoção para POST /adocoes e atualiza as listagens.
 * @param {SubmitEvent} event
 */
async function aoSubmeterFormularioAdocao(event) {
    event.preventDefault();

    const idAnimalTexto = selectAnimalAdocao.value;
    const nomeAdotante = inputNomeAdotante.value.trim();
    const telefone = inputTelefoneAdotante.value.trim();
    const email = inputEmailAdotante.value.trim();

    if (!idAnimalTexto || !nomeAdotante || !telefone || !email) {
        exibirMensagem("Preencha todos os campos do formulário de adoção.", "erro");
        return;
    }

    const payload = {
        nome_adotante: nomeAdotante,
        telefone,
        email,
        id_animal: Number.parseInt(idAnimalTexto, 10),
    };

    try {
        btnAdotar.disabled = true;
        const response = await fetch(`${API_BASE_URL}/adocoes`, {
            method: "POST",
            headers: { ...JSON_HEADERS, Accept: "application/json" },
            body: JSON.stringify(payload),
        });

        if (response.status === 404) {
            throw new Error("Animal não encontrado.");
        }

        if (!response.ok) {
            const detalhe = await extrairMensagemErroApi(
                response,
                `Não foi possível registrar a adoção (HTTP ${response.status}).`
            );
            throw new Error(detalhe);
        }

        formAdocao.reset();
        await Promise.all([listarAnimais(), listarAdocoes()]);
        exibirMensagem("Adoção registrada com sucesso!", "sucesso");
    } catch (error) {
        tratarExcecaoRequisicao(error);
    } finally {
        btnAdotar.disabled = false;
    }
}

// ============================================================================
// Registro de Eventos
// ============================================================================

document.addEventListener("DOMContentLoaded", () => {
    listarAnimais();
    listarAdocoes();
});

formAnimal?.addEventListener("submit", aoSubmeterFormularioAnimal);
btnCancelar?.addEventListener("click", resetarFormularioAnimal);

inputBuscaAnimal?.addEventListener("input", aplicarFiltrosERenderizar);
selectFiltroStatus?.addEventListener("change", aplicarFiltrosERenderizar);
btnAtualizarAnimais?.addEventListener("click", listarAnimais);

formAdocao?.addEventListener("submit", aoSubmeterFormularioAdocao);
btnAtualizarAdocoes?.addEventListener("click", listarAdocoes);

// Delegação de eventos nos botões dos cards de animais (Detalhes, Editar, Excluir)
listaAnimaisContainer?.addEventListener("click", async (event) => {
    const botao = event.target.closest("button");
    if (!botao) return;

    const animalId = botao.dataset.id;
    if (!animalId) return;

    if (botao.classList.contains("btn-detalhes")) {
        await abrirModalDetalhes(animalId);
        return;
    }

    if (botao.classList.contains("btn-editar")) {
        try {
            const animal = await buscarAnimalPorId(animalId);
            ativarModoEdicao(animal);
        } catch (error) {
            tratarExcecaoRequisicao(error);
        }
        return;
    }

    if (botao.classList.contains("btn-excluir")) {
        const nomeAnimal = botao.dataset.nome || `Animal #${animalId}`;
        abrirModalConfirmacao(animalId, nomeAnimal);
    }
});

// Eventos dos modais
btnFecharDetalhes?.addEventListener("click", fecharModalDetalhes);
btnOkDetalhes?.addEventListener("click", fecharModalDetalhes);
modalDetalhes?.addEventListener("click", (event) => {
    if (event.target === modalDetalhes) fecharModalDetalhes();
});

btnFecharConfirmacao?.addEventListener("click", fecharModalConfirmacao);
btnCancelarExclusao?.addEventListener("click", fecharModalConfirmacao);
btnConfirmarExclusao?.addEventListener("click", confirmarExclusaoAnimal);
modalConfirmacao?.addEventListener("click", (event) => {
    if (event.target === modalConfirmacao) fecharModalConfirmacao();
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        if (!modalDetalhes.hidden) fecharModalDetalhes();
        if (!modalConfirmacao.hidden) fecharModalConfirmacao();
    }
});
