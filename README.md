# Order Tracking Microservice

Microserviço de rastreio de pedidos para integração com a API da transportadora Carriers, desenvolvido com arquitetura de microsserviços utilizando Node.js, TypeScript, MongoDB e Kafka.

## 🏗️ Arquitetura

### Componentes Principais

1. **Microserviço de Rastreio de Pedidos**
   - Consulta periódica à API da transportadora
   - Atualização automática de eventos de rastreio
   - Publicação de eventos via Kafka

2. **Banco de Dados NoSQL (MongoDB)**
   - Armazenamento flexível de eventos de rastreio
   - Alta performance para consultas baseadas em chave única

3. **Sistema de Mensageria (Kafka)**
   - Comunicação assíncrona entre microsserviços
   - Publicação de eventos de rastreio

4. **Scheduler**
   - Consultas periódicas automáticas à API
   - Controle de retry e desativação automática

## 📋 Funcionalidades

- ✅ Integração com API da transportadora Carriers
- ✅ Rastreio automático e periódico de pedidos
- ✅ Armazenamento de eventos de rastreio
- ✅ Publicação de eventos via Kafka
- ✅ API REST para consultas e gerenciamento
- ✅ Health checks e monitoramento
- ✅ Logs estruturados
- ✅ Containerização com Docker

## 🚀 Instalação e Execução

### Pré-requisitos

- Node.js 18+
- MongoDB
- Apache Kafka
- Docker e Docker Compose (opcional)

### Instalação Local

1. **Clone o repositório**
```bash
git clone <repository-url>
cd order-tracking-service
```

2. **Instale as dependências**
```bash
npm install
```

3. **Configure as variáveis de ambiente**
```bash
cp .env.example .env
# Edite o arquivo .env com suas configurações
```

4. **Execute o build**
```bash
npm run build
```

5. **Inicie o serviço**
```bash
npm start
```

### Execução com Docker

1. **Configure o token da API**
```bash
export CARRIERS_API_TOKEN="seu-token-aqui"
```

2. **Execute com Docker Compose**
```bash
docker-compose up -d
```

## 📡 API Endpoints

### Rastreio de Pedidos

#### Criar Rastreio
```http
POST /api/v1/tracking
Content-Type: application/json

{
  "trackingCode": "SM82886187440BM"
}
```

#### Consultar Rastreio
```http
GET /api/v1/tracking/{trackingCode}
```

#### Atualizar Rastreio Manualmente
```http
PUT /api/v1/tracking/{trackingCode}
```

#### Listar Rastreios Ativos
```http
GET /api/v1/tracking
```

#### Desativar Rastreio
```http
DELETE /api/v1/tracking/{trackingCode}
```

#### Processar Manualmente
```http
POST /api/v1/tracking/{trackingCode}/process
```

### Monitoramento

#### Health Check
```http
GET /api/v1/health
```

#### Status do Sistema
```http
GET /api/v1/status
```

## 📊 Estrutura de Dados

### Evento de Rastreio
```json
{
  "timestamp": "2025-01-20T10:30:00Z",
  "status": "Em trânsito",
  "location": "São Paulo, SP",
  "description": "Objeto em trânsito para unidade de destino"
}
```

### Registro de Rastreio
```json
{
  "_id": "ObjectId",
  "trackingCode": "SM82886187440BM",
  "carrier": "Carriers",
  "events": [
    {
      "timestamp": "2025-01-20T10:30:00Z",
      "status": "Em trânsito",
      "location": "São Paulo, SP"
    }
  ],
  "lastUpdated": "2025-01-20T10:30:00Z",
  "isActive": true,
  "createdAt": "2025-01-20T09:00:00Z"
}
```

## 🔧 Configuração

### Variáveis de Ambiente

| Variável | Descrição | Padrão |
|----------|-----------|---------|
| `PORT` | Porta do servidor | `3000` |
| `NODE_ENV` | Ambiente de execução | `development` |
| `MONGODB_URI` | URI do MongoDB | `mongodb://localhost:27017/order-tracking` |
| `KAFKA_BROKERS` | Brokers do Kafka | `localhost:9092` |
| `KAFKA_CLIENT_ID` | ID do cliente Kafka | `order-tracking-service` |
| `KAFKA_GROUP_ID` | Grupo do consumidor | `tracking-events-group` |
| `KAFKA_TOPIC` | Tópico do Kafka | `tracking-events` |
| `CARRIERS_API_URL` | URL da API Carriers | `http://api.carriers.com.br/client` |
| `CARRIERS_API_TOKEN` | Token da API Carriers | **obrigatório** |
| `TRACKING_INTERVAL_MINUTES` | Intervalo de consulta | `30` |
| `MAX_RETRIES` | Máximo de tentativas | `3` |
| `LOG_LEVEL` | Nível de log | `info` |

## 📈 Fluxo de Funcionamento

1. **Criação de Rastreio**
   - Cliente envia código de rastreio via API
   - Sistema valida o código com a API Carriers
   - Cria registro no banco de dados
   - Agenda próxima consulta
   - Publica evento Kafka

2. **Atualização Automática**
   - Scheduler executa consultas periódicas
   - Sistema consulta API Carriers
   - Compara novos eventos com existentes
   - Atualiza banco de dados se houver mudanças
   - Publica eventos de atualização via Kafka

3. **Processamento de Eventos**
   - Consumer Kafka processa eventos
   - Envia notificações (simulado)
   - Atualiza dashboard interno (simulado)
   - Desativa rastreio para pacotes entregues

## 🔍 Monitoramento e Logs

### Health Checks
- **Database**: Conectividade com MongoDB
- **Carriers API**: Disponibilidade da API externa
- **Kafka**: Conectividade com brokers
- **Scheduler**: Status do agendador
- **Event Processor**: Status do processador de eventos

### Logs Estruturados
- Logs em formato JSON com Winston
- Diferentes níveis: error, warn, info, debug
- Rotação automática de arquivos
- Correlação de requests

### Métricas de Sistema
- Número de rastreios ativos
- Jobs pendentes no scheduler
- Status dos componentes
- Performance de requests

## 🧪 Testes

```bash
# Executar testes
npm test

# Testes com coverage
npm run test:coverage

# Lint
npm run lint

# Type checking
npm run typecheck
```

## 🚀 Deploy

### Ambiente de Produção

1. **Configure variáveis de ambiente**
2. **Execute build de produção**
```bash
npm run build
```

3. **Inicie com PM2 ou similar**
```bash
pm2 start dist/index.js --name order-tracking-service
```

### Docker em Produção

```bash
# Build da imagem
docker build -t order-tracking-service .

# Execute com configurações de produção
docker run -d \
  --name order-tracking-service \
  -p 3000:3000 \
  -e NODE_ENV=production \
  -e MONGODB_URI=mongodb://mongodb:27017/order-tracking \
  -e KAFKA_BROKERS=kafka:9092 \
  -e CARRIERS_API_TOKEN=seu-token \
  order-tracking-service
```

## 🔐 Segurança

- Validação de entrada em todos os endpoints
- Rate limiting (recomendado para produção)
- Logs de auditoria
- Não exposição de informações sensíveis
- Validação de tokens de API

## 📝 Próximos Passos

- [ ] Implementação de rate limiting
- [ ] Métricas com Prometheus
- [ ] Dashboard de monitoramento
- [ ] Testes de integração
- [ ] CI/CD pipeline
- [ ] Documentação OpenAPI/Swagger

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature
3. Commit suas mudanças
4. Push para a branch
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

---
