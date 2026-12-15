# Sistema Web de Adoção de Animais

Interface web desenvolvida exclusivamente com **HTML5**, **CSS3** e **JavaScript puro (Vanilla JS)** para consumo da API REST em **FastAPI** do repositório [`adocao-animais-ifrn-api`](https://github.com/Eduxx007/adocao-animais-ifrn-api.git).

---

## 1. Visão Geral da Arquitetura

O projeto adota o modelo **Cliente-Servidor (Client-Server)** com separação clara de responsabilidades:

- **Cliente (Frontend):** Executado diretamente no navegador do usuário (`index.html`, `css/style.css` e `js/script.js`). É responsável pela apresentação visual, validação inicial de formulários, captura de eventos do usuário e atualização dinâmica do DOM.
- **Servidor (Backend):** API REST desenvolvida em Python com **FastAPI** e executada via **Uvicorn** em `http://127.0.0.1:8000`. Recebe requisições HTTP, aplica regras de negócio, valida dados com Pydantic e retorna respostas estruturadas.
- **Comunicação (REST + JSON):** O frontend utiliza a **Fetch API** (`async/await`) para trocar mensagens no formato **JSON** (`Content-Type: application/json`) por meio dos métodos HTTP `GET`, `POST`, `PUT` e `DELETE`.
- **Persistência em Memória RAM:** Nesta versão da API, os registros de animais e adoções são mantidos em estruturas em memória RAM durante a execução do servidor.

```text
[ Navegador (HTML5 + CSS3 + JS) ]
        │
        │  Requisições HTTP (GET, POST, PUT, DELETE) + JSON
        ▼
[ API REST FastAPI / Uvicorn (http://127.0.0.1:8000) ]
        │
        │  Leitura e escrita
        ▼
[ Armazenamento em Memória RAM ]
```

---

## 2. Estrutura de Pastas do Projeto

```text
projeto-adocao/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── script.js
└── README.md
```

- `index.html`: Estrutura semântica da aplicação, formulários (`#form-animal` e `#form-adocao`), banner de feedback (`#mensagem-container`), grid de cards (`#lista-animais`), tabela de adoções e modais de detalhes e confirmação.
- `css/style.css`: Estilização responsiva em CSS3 puro com paleta acolhedora, variáveis CSS (`:root`), Flexbox, CSS Grid e transições suaves.
- `js/script.js`: Integração com os endpoints da API, manipulação do DOM, tratamento de status HTTP (`response.ok` e `404`) e captura de falhas de rede (`try/catch`).
- `README.md`: Documentação técnica, roteiro de testes e guia de defesa.

---

## 3. Instruções de Execução Passo a Passo

### Passo 1: Clonar e iniciar o Backend (FastAPI)

1. Abra o terminal e clone o repositório da API:
   ```bash
   git clone https://github.com/Eduxx007/adocao-animais-ifrn-api.git
   ```
2. Acesse a pasta do repositório e instale o FastAPI (caso ainda não esteja instalado):
   ```bash
   cd adocao-animais-ifrn-api
   pip install "fastapi[standard]"
   ```
3. Entre na pasta `app` e inicie o servidor com o Uvicorn:
   ```bash
   cd app
   uvicorn main:app --reload
   ```
   *(Caso o comando `uvicorn` não esteja no `PATH`, utilize `python -m uvicorn main:app --reload`.)*
4. Confirme no navegador que a API está ativa acessando:
   - Raiz da API: `http://127.0.0.1:8000`
   - Documentação Swagger UI: `http://127.0.0.1:8000/docs`

### Passo 2: Abrir o Frontend no Navegador

1. Acesse a pasta `projeto-adocao/`.
2. Abra o arquivo `index.html` diretamente no navegador (duplo clique ou via extensão como *Live Server*).
3. Ao carregar a página, o evento `DOMContentLoaded` executará automaticamente a listagem inicial (`GET /animais`).

> **Nota sobre CORS:** Caso o navegador bloqueie requisições de origem cruzada ao testar localmente, certifique-se de que o middleware `CORSMiddleware` esteja configurado no backend FastAPI ou sirva o frontend por um servidor local compatível.

---

## 4. Roteiro Prático de Testes Obrigatórios

Siga esta sequência durante a demonstração prática:

### 1. Cadastrar 3 animais (`POST /animais`)
No formulário **Cadastrar Animal** (`#form-animal`), cadastre os três registros abaixo clicando em **Salvar Animal** após cada preenchimento:

1. **Animal 1:** Nome: `Rex` | Espécie: `Cachorro` | Raça: `Caramelo` | Idade: `3` | Porte: `Médio`
2. **Animal 2:** Nome: `Mia` | Espécie: `Gato` | Raça: `Siamês` | Idade: `2` | Porte: `Pequeno`
3. **Animal 3:** Nome: `Thor` | Espécie: `Cachorro` | Raça: `Labrador` | Idade: `5` | Porte: `Grande`

**Resultado esperado:** Banner verde de sucesso em `#mensagem-container` a cada cadastro e atualização imediata da listagem.

### 2. Listar os animais cadastrados (`GET /animais`)
- Verifique na seção **Animais Cadastrados** que os 3 cards aparecem com ID, nome, espécie, raça, idade, porte e status `Disponível`.
- Teste também a barra de busca (`#busca-animal`) e o filtro por status (`#filtro-status`).

### 3. Consultar detalhes individuais pelo ID (`GET /animais/{animal_id}`)
- Clique no botão **Detalhes** de um dos cards (ex.: `Rex`).
- **Resultado esperado:** O modal **Detalhes do Animal** (`#modal-detalhes`) é aberto exibindo os dados retornados pela API para aquele ID. Feche o modal clicando em **Fechar** ou pressionando `Esc`.

### 4. Editar os dados de 1 animal e conferir atualização (`PUT /animais/{animal_id}`)
- Clique no botão **Editar** no card da `Mia`.
- Observe que o formulário principal é preenchido com os dados atuais e alterna para o modo de edição (`Atualizar Animal` + botão `Cancelar Edição`).
- Altere a idade para `3` (ou o porte) e clique em **Atualizar Animal**.
- **Resultado esperado:** Banner verde de sucesso e card atualizado na listagem.

### 5. Excluir 1 animal (`DELETE /animais/{animal_id}`)
- Clique no botão **Excluir** no card do `Thor`.
- No modal de confirmação (`#modal-confirmacao`), clique em **Excluir Animal**.
- **Resultado esperado:** Banner verde confirmando a exclusão e remoção imediata do card da listagem.

### 6. Testar requisição para ID inexistente (Erro HTTP 404)
- Para simular um ID inexistente pela própria interface: abra duas abas com o sistema, exclua um animal na Aba 1 e tente clicar em **Detalhes** ou **Editar** nesse mesmo animal na Aba 2 (ou execute `abrirModalDetalhes(999)` no Console do DevTools).
- **Resultado esperado:** A API retorna `404 Not Found`, e o frontend exibe o banner vermelho com a mensagem: `"Animal não encontrado."`.

### 7. Testar comportamento com a API desligada
- No terminal onde o servidor FastAPI está rodando, pressione `Ctrl + C` para encerrar o Uvicorn.
- Na interface web, clique em **Atualizar** ou tente cadastrar um animal.
- **Resultado esperado:** O bloco `try/catch` captura a falha de rede e exibe o alerta vermelho:
  `"Não foi possível conectar ao servidor. Verifique se a API está em execução em http://127.0.0.1:8000."`

---

## 5. Guia de Respostas para a Defesa com o Professor

### a) Qual a diferença entre frontend e backend neste projeto?
O **frontend** é a camada visual executada no navegador (`index.html`, `css/style.css` e `js/script.js`), responsável pela interface com o usuário, captura de eventos e exibição dos dados no DOM. O **backend** é a API REST em FastAPI (`http://127.0.0.1:8000`), executada no servidor com Python/Uvicorn, responsável por receber as requisições HTTP, validar os dados com Pydantic, aplicar as regras de negócio e gerenciar os registros em memória.

### b) O que acontece quando o usuário solicita o cadastro de um animal?
Ao enviar o formulário `#form-animal`, o JavaScript intercepta o evento `submit` (`event.preventDefault()`), valida os campos preenchidos, monta um objeto JavaScript com `{ nome, especie, raca, idade, porte }`, converte-o para JSON com `JSON.stringify()` e envia uma requisição `POST /animais` via `fetch()`. A API valida o payload, cria o registro com um ID e status `"Disponível"` e devolve a resposta JSON. O frontend verifica `response.ok`, limpa o formulário, chama `listarAnimais()` para atualizar os cards e exibe a mensagem verde de sucesso.

### c) Qual a função do Fetch API?
A **Fetch API** (`fetch()`) é a interface nativa do JavaScript usada para realizar requisições HTTP assíncronas do navegador para a API REST sem recarregar a página. Combinada com `async/await`, ela permite enviar cabeçalhos e corpos em JSON e aguardar o objeto `Response` retornado pelo servidor.

### d) Qual a diferença entre os métodos GET, POST, PUT e DELETE?
Cada método HTTP representa uma operação semântica sobre o recurso `/animais`:
- **GET:** Consulta dados sem alterar o estado do servidor (`GET /animais` lista todos; `GET /animais/{id}` busca um específico).
- **POST:** Cria um novo recurso no servidor (`POST /animais` cadastra um novo animal).
- **PUT:** Atualiza os dados de um recurso existente identificado pelo ID (`PUT /animais/{id}`).
- **DELETE:** Remove um recurso existente identificado pelo ID (`DELETE /animais/{id}`).

### e) Por que os dados são enviados e recebidos em formato JSON?
O **JSON (JavaScript Object Notation)** é um formato leve, legível e independente de linguagem, amplamente adotado em APIs REST. Ele permite que o frontend em JavaScript e o backend em Python/FastAPI troquem estruturas de dados compatíveis de forma padronizada, utilizando o cabeçalho `Content-Type: application/json`.

### f) O que significa uma resposta HTTP 404 e como ela é tratada no frontend?
O código **HTTP 404 (Not Found)** indica que o recurso solicitado (por exemplo, um animal com determinado `id`) não existe no servidor. No `js/script.js`, após a chamada `fetch()`, verificamos `if (response.status === 404)` antes de prosseguir e lançamos um erro com a mensagem `"Animal não encontrado."`, que é capturado pelo `catch` e exibido no banner vermelho `#mensagem-container`.

### g) Como o frontend identifica se a operação foi concluída com sucesso?
Por meio da propriedade booleana **`response.ok`** da Fetch API, que é `true` apenas quando o código de status HTTP está na faixa de sucesso (`200` a `299`). Caso `response.ok` seja `false`, o frontend extrai a mensagem de erro da resposta e interrompe o fluxo normal lançando uma exceção.

### h) Onde os dados ficam armazenados nesta versão da API e o que ocorre ao reiniciar o Uvicorn?
Nesta versão acadêmica da API, os dados ficam armazenados apenas em **memória RAM** (estruturas em memória do processo Python). Como não há banco de dados persistente em disco, **todos os registros cadastrados ou alterados são perdidos ao reiniciar o Uvicorn**, retornando ao estado inicial da aplicação.

### i) O que acontece se a API estiver desligada?
A função `fetch()` falha ao tentar estabelecer a conexão TCP com `http://127.0.0.1:8000` e rejeita a *Promise* lançando um `TypeError` (erro de rede). Como todas as requisições estão envolvidas em blocos `try/catch`, a exceção é capturada pela função `tratarExcecaoRequisicao()`, que exibe no banner `#mensagem-container` o alerta amigável: `"Não foi possível conectar ao servidor. Verifique se a API está em execução em http://127.0.0.1:8000."`.
