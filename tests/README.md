# Testes do Chatbot

Este diretório contém todos os testes do projeto, organizados de forma estruturada seguindo as melhores práticas.

## Estrutura

```
tests/
├── setup.ts                    # Configuração global dos testes
├── unit/                       # Testes unitários
│   ├── types/
│   │   └── events.test.ts     # Testes do EventEmitter
│   ├── engines/
│   │   └── websocket.test.ts  # Testes do WebSocketEngine
│   └── chatbot.test.ts        # Testes da classe Chatbot
└── integration/                # Testes de integração
    └── chatbot-integration.test.ts
```

## Tipos de Testes

### Testes Unitários (`tests/unit/`)
- **EventEmitter**: Testa o sistema de eventos isoladamente
- **WebSocketEngine**: Testa a engine WebSocket com mocks
- **Chatbot**: Testa a classe principal com dependências mockadas

### Testes de Integração (`tests/integration/`)
- **Chatbot Integration**: Testa o fluxo completo end-to-end
- **Performance**: Testa estabilidade com múltiplas mensagens
- **Event Propagation**: Testa propagação de eventos através da cadeia

## Scripts Disponíveis

```bash
# Executar todos os testes
npm test

# Executar testes em modo watch
npm run test:watch

# Executar testes com cobertura
npm run test:coverage

# Executar apenas testes unitários
npm run test:unit

# Executar apenas testes de integração
npm run test:integration

# Executar testes para CI/CD
npm run test:ci
```

## Configuração

Os testes estão configurados com:
- **Jest**: Framework de testes
- **ts-jest**: Suporte para TypeScript
- **Coverage**: Relatórios de cobertura de código
- **Mocks**: Para isolamento de dependências
- **Setup Global**: Configuração compartilhada

## Padrões Seguidos

1. **AAA Pattern**: Arrange, Act, Assert
2. **Mocking**: Dependências externas são mockadas
3. **Isolation**: Cada teste é independente
4. **Descriptive Names**: Nomes descritivos para testes
5. **Coverage**: Cobertura mínima de 80%

## Executando Testes

```bash
# Instalar dependências (se ainda não instalou)
npm install

# Executar todos os testes
npm test

# Ver cobertura detalhada
npm run test:coverage
```

## Adicionando Novos Testes

1. Crie o arquivo `.test.ts` na pasta apropriada
2. Importe as dependências necessárias
3. Use `describe` para agrupar testes relacionados
4. Use `it` ou `test` para casos de teste individuais
5. Siga o padrão AAA (Arrange, Act, Assert)
6. Execute `npm test` para verificar
