export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      auditoria: {
        Row: {
          acao: string
          antes: Json | null
          depois: Json | null
          em: string
          id: number
          registro_id: string
          tabela: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          antes?: Json | null
          depois?: Json | null
          em?: string
          id?: never
          registro_id: string
          tabela: string
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          antes?: Json | null
          depois?: Json | null
          em?: string
          id?: never
          registro_id?: string
          tabela?: string
          usuario_id?: string | null
        }
        Relationships: []
      }
      campanha_destinatarios: {
        Row: {
          cliente_id: number | null
          criado_em: string
          descadastrado_em: string | null
          email: string
          razao_social: string
          token: string
          ultimo_envio: string | null
          vendedor_id: string
        }
        ComputedFields: never
        Insert: {
          cliente_id?: number | null
          criado_em?: string
          descadastrado_em?: string | null
          email: string
          razao_social: string
          token?: string
          ultimo_envio?: string | null
          vendedor_id: string
        }
        Update: {
          cliente_id?: number | null
          criado_em?: string
          descadastrado_em?: string | null
          email?: string
          razao_social?: string
          token?: string
          ultimo_envio?: string | null
          vendedor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campanha_destinatarios_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campanha_destinatarios_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      campanha_envios: {
        Row: {
          email: string
          enviado_em: string
          enviado_por: string | null
          erro: string | null
          id: number
          id_servico: string | null
          modelo: string | null
          status: string
          tipo: string
          vendedor_id: string | null
        }
        ComputedFields: never
        Insert: {
          email: string
          enviado_em?: string
          enviado_por?: string | null
          erro?: string | null
          id?: never
          id_servico?: string | null
          modelo?: string | null
          status: string
          tipo: string
          vendedor_id?: string | null
        }
        Update: {
          email?: string
          enviado_em?: string
          enviado_por?: string | null
          erro?: string | null
          id?: never
          id_servico?: string | null
          modelo?: string | null
          status?: string
          tipo?: string
          vendedor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campanha_envios_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      categorias: {
        Row: {
          criado_em: string
          id: number
          nome: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: never
          nome: string
        }
        Update: {
          criado_em?: string
          id?: never
          nome?: string
        }
        Relationships: []
      }
      clientes: {
        Row: {
          atualizado_em: string
          bairro: string | null
          celular: string | null
          cep: string | null
          cidade: string | null
          codigo_legado: string | null
          contato: string | null
          contribuinte_icms: boolean | null
          criado_em: string
          criado_por: string | null
          documento: string | null
          email: string | null
          endereco: string | null
          excluido_em: string | null
          fantasia: string | null
          id: number
          ie: string | null
          razao_social: string
          telefone: string | null
          uf: string | null
          vendedor_legado: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          bairro?: string | null
          celular?: string | null
          cep?: string | null
          cidade?: string | null
          codigo_legado?: string | null
          contato?: string | null
          contribuinte_icms?: boolean | null
          criado_em?: string
          criado_por?: string | null
          documento?: string | null
          email?: string | null
          endereco?: string | null
          excluido_em?: string | null
          fantasia?: string | null
          id?: never
          ie?: string | null
          razao_social: string
          telefone?: string | null
          uf?: string | null
          vendedor_legado?: string | null
        }
        Update: {
          atualizado_em?: string
          bairro?: string | null
          celular?: string | null
          cep?: string | null
          cidade?: string | null
          codigo_legado?: string | null
          contato?: string | null
          contribuinte_icms?: boolean | null
          criado_em?: string
          criado_por?: string | null
          documento?: string | null
          email?: string | null
          endereco?: string | null
          excluido_em?: string | null
          fantasia?: string | null
          id?: never
          ie?: string | null
          razao_social?: string
          telefone?: string | null
          uf?: string | null
          vendedor_legado?: string | null
        }
        Relationships: []
      }
      compra_itens: {
        Row: {
          compra_id: number
          custo_com_ipi: number | null
          desconto: number | null
          id: number
          marca_id: number
          ordem: number
          produto_id: string
          quantidade: number
          recebido: number
        }
        ComputedFields: never
        Insert: {
          compra_id: number
          custo_com_ipi?: number | null
          desconto?: number | null
          id?: never
          marca_id: number
          ordem: number
          produto_id: string
          quantidade: number
          recebido?: number
        }
        Update: {
          compra_id?: number
          custo_com_ipi?: number | null
          desconto?: number | null
          id?: never
          marca_id?: number
          ordem?: number
          produto_id?: string
          quantidade?: number
          recebido?: number
        }
        Relationships: [
          {
            foreignKeyName: "compra_itens_compra_id_fkey"
            columns: ["compra_id"]
            isOneToOne: false
            referencedRelation: "compras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_itens_marca_id_fkey"
            columns: ["marca_id"]
            isOneToOne: false
            referencedRelation: "marcas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_valorizado"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_sem_custo"
            referencedColumns: ["id"]
          },
        ]
      }
      compras: {
        Row: {
          ano_pedido: number | null
          cancelada_em: string | null
          criado_em: string
          criado_por: string | null
          desconto: number | null
          fornecedor: string
          id: number
          numero_pedido: number | null
          observacoes: string | null
          pedido_fornecedor: string | null
          previsao: string | null
          recebida_em: string | null
          status: Database["public"]["Enums"]["status_compra"]
        }
        ComputedFields: never
        Insert: {
          ano_pedido?: number | null
          cancelada_em?: string | null
          criado_em?: string
          criado_por?: string | null
          desconto?: number | null
          fornecedor: string
          id?: never
          numero_pedido?: number | null
          observacoes?: string | null
          pedido_fornecedor?: string | null
          previsao?: string | null
          recebida_em?: string | null
          status?: Database["public"]["Enums"]["status_compra"]
        }
        Update: {
          ano_pedido?: number | null
          cancelada_em?: string | null
          criado_em?: string
          criado_por?: string | null
          desconto?: number | null
          fornecedor?: string
          id?: never
          numero_pedido?: number | null
          observacoes?: string | null
          pedido_fornecedor?: string | null
          previsao?: string | null
          recebida_em?: string | null
          status?: Database["public"]["Enums"]["status_compra"]
        }
        Relationships: []
      }
      conferencias_dia: {
        Row: {
          conferido_em: string
          conferido_por: string
          dia: string
          movimentos: number
          observacoes: string | null
          ultimo_movimento_em: string | null
        }
        ComputedFields: never
        Insert: {
          conferido_em?: string
          conferido_por?: string
          dia: string
          movimentos: number
          observacoes?: string | null
          ultimo_movimento_em?: string | null
        }
        Update: {
          conferido_em?: string
          conferido_por?: string
          dia?: string
          movimentos?: number
          observacoes?: string | null
          ultimo_movimento_em?: string | null
        }
        Relationships: []
      }
      configuracoes: {
        Row: {
          atualizado_em: string
          chave: string
          descricao: string | null
          valor: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          chave: string
          descricao?: string | null
          valor: NonNullable<Json>
        }
        Update: {
          atualizado_em?: string
          chave?: string
          descricao?: string | null
          valor?: NonNullable<Json>
        }
        Relationships: []
      }
      custos: {
        Row: {
          criado_em: string
          custo_com_ipi: number
          fonte: string
          id: number
          marca_id: number | null
          origem_id: string | null
          produto_id: string
          usuario_id: string | null
          vigente_desde: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          custo_com_ipi: number
          fonte: string
          id?: never
          marca_id?: number | null
          origem_id?: string | null
          produto_id: string
          usuario_id?: string | null
          vigente_desde?: string
        }
        Update: {
          criado_em?: string
          custo_com_ipi?: number
          fonte?: string
          id?: never
          marca_id?: number | null
          origem_id?: string | null
          produto_id?: string
          usuario_id?: string | null
          vigente_desde?: string
        }
        Relationships: [
          {
            foreignKeyName: "custos_marca_id_fkey"
            columns: ["marca_id"]
            isOneToOne: false
            referencedRelation: "marcas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_valorizado"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_sem_custo"
            referencedColumns: ["id"]
          },
        ]
      }
      importacoes_estoque: {
        Row: {
          arquivo: string
          criado_em: string
          criado_por: string
          grupo: string | null
          hash: string
          id: number
          resumo: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          arquivo: string
          criado_em?: string
          criado_por?: string
          grupo?: string | null
          hash: string
          id?: never
          resumo?: NonNullable<Json>
        }
        Update: {
          arquivo?: string
          criado_em?: string
          criado_por?: string
          grupo?: string | null
          hash?: string
          id?: never
          resumo?: NonNullable<Json>
        }
        Relationships: []
      }
      inventario_contagens: {
        Row: {
          contado_em: string
          contado_por: string | null
          inventario_id: number
          marca_id: number
          produto_id: string
          quantidade: number
        }
        ComputedFields: never
        Insert: {
          contado_em?: string
          contado_por?: string | null
          inventario_id: number
          marca_id: number
          produto_id: string
          quantidade: number
        }
        Update: {
          contado_em?: string
          contado_por?: string | null
          inventario_id?: number
          marca_id?: number
          produto_id?: string
          quantidade?: number
        }
        Relationships: [
          {
            foreignKeyName: "inventario_contagens_inventario_id_fkey"
            columns: ["inventario_id"]
            isOneToOne: false
            referencedRelation: "inventarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventario_contagens_marca_id_fkey"
            columns: ["marca_id"]
            isOneToOne: false
            referencedRelation: "marcas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventario_contagens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventario_contagens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_valorizado"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventario_contagens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventario_contagens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_sem_custo"
            referencedColumns: ["id"]
          },
        ]
      }
      inventarios: {
        Row: {
          categoria_id: number | null
          criado_em: string
          criado_por: string | null
          finalizado_em: string | null
          finalizado_por: string | null
          id: number
          observacoes: string | null
          status: Database["public"]["Enums"]["status_inventario"]
          titulo: string
        }
        ComputedFields: never
        Insert: {
          categoria_id?: number | null
          criado_em?: string
          criado_por?: string | null
          finalizado_em?: string | null
          finalizado_por?: string | null
          id?: never
          observacoes?: string | null
          status?: Database["public"]["Enums"]["status_inventario"]
          titulo: string
        }
        Update: {
          categoria_id?: number | null
          criado_em?: string
          criado_por?: string | null
          finalizado_em?: string | null
          finalizado_por?: string | null
          id?: never
          observacoes?: string | null
          status?: Database["public"]["Enums"]["status_inventario"]
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventarios_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
        ]
      }
      captacao_registros: {
        Row: {
          id: string
          tipo: string
          prospeccao_id: number | null
          orgao_cnpj: string | null
          orgao: string | null
          uf: string | null
          municipio: string | null
          objeto: string | null
          valor: number | null
          data: string | null
          fornecedor_cnpj: string | null
          fornecedor: string | null
          itens: Json
          criado_em: string
        }
        Insert: {
          id: string
          tipo: string
          prospeccao_id?: number | null
          orgao_cnpj?: string | null
          orgao?: string | null
          uf?: string | null
          municipio?: string | null
          objeto?: string | null
          valor?: number | null
          data?: string | null
          fornecedor_cnpj?: string | null
          fornecedor?: string | null
          itens?: Json
          criado_em?: string
        }
        Update: {
          id?: string
          tipo?: string
          prospeccao_id?: number | null
          orgao_cnpj?: string | null
          orgao?: string | null
          uf?: string | null
          municipio?: string | null
          objeto?: string | null
          valor?: number | null
          data?: string | null
          fornecedor_cnpj?: string | null
          fornecedor?: string | null
          itens?: Json
          criado_em?: string
        }
        Relationships: []
      }
      licitacao_resultados: {
        Row: {
          id: number
          numero_controle: string
          item: number
          descricao: string | null
          quantidade: number | null
          unidade: string | null
          valor_unitario: number | null
          valor_estimado: number | null
          fornecedor_cnpj: string | null
          fornecedor: string | null
          orgao: string | null
          uf: string | null
          data: string | null
          criado_em: string
        }
        Insert: {
          id?: number
          numero_controle: string
          item: number
          descricao?: string | null
          quantidade?: number | null
          unidade?: string | null
          valor_unitario?: number | null
          valor_estimado?: number | null
          fornecedor_cnpj?: string | null
          fornecedor?: string | null
          orgao?: string | null
          uf?: string | null
          data?: string | null
          criado_em?: string
        }
        Update: {
          id?: number
          numero_controle?: string
          item?: number
          descricao?: string | null
          quantidade?: number | null
          unidade?: string | null
          valor_unitario?: number | null
          valor_estimado?: number | null
          fornecedor_cnpj?: string | null
          fornecedor?: string | null
          orgao?: string | null
          uf?: string | null
          data?: string | null
          criado_em?: string
        }
        Relationships: []
      }
      notas_compra: {
        Row: {
          id: number
          chave: string
          numero: string
          serie: string | null
          emitida_em: string | null
          fornecedor_doc: string | null
          fornecedor_nome: string | null
          valor: number | null
          importada_por: string | null
          importada_em: string
        }
        Insert: {
          id?: number
          chave?: string
          numero?: string
          serie?: string | null
          emitida_em?: string | null
          fornecedor_doc?: string | null
          fornecedor_nome?: string | null
          valor?: number | null
          importada_por?: string | null
          importada_em?: string
        }
        Update: {
          id?: number
          chave?: string
          numero?: string
          serie?: string | null
          emitida_em?: string | null
          fornecedor_doc?: string | null
          fornecedor_nome?: string | null
          valor?: number | null
          importada_por?: string | null
          importada_em?: string
        }
        Relationships: []
      }
      compra_notas: {
        Row: { id: number; compra_id: number; numero: string; chave: string; fornecedor: string | null; valor: number | null; emitida_em: string | null; xml: string; criado_em: string; criado_por: string | null };
        Insert: { compra_id: number; numero: string; chave: string; xml: string; fornecedor?: string | null; valor?: number | null; emitida_em?: string | null };
        Update: { numero?: string };
        Relationships: [];
      };
      produto_codigos_fornecedor: {
        Row: { fornecedor_doc: string; codigo: string; produto_id: string };
        Insert: { fornecedor_doc: string; codigo: string; produto_id: string };
        Update: { fornecedor_doc?: string; codigo?: string; produto_id?: string };
        Relationships: [];
      };
      notas_compra_itens: {
        Row: {
          id: number
          nota_id: number
          ordem: number
          codigo: string | null
          descricao: string
          ncm: string | null
          cfop: string | null
          unidade: string | null
          quantidade: number | null
          valor_unit: number | null
          valor_total: number | null
          produto_id: string | null
          ligado_por: string | null
        }
        Insert: {
          id?: number
          nota_id?: number
          ordem?: number
          codigo?: string | null
          descricao?: string
          ncm?: string | null
          cfop?: string | null
          unidade?: string | null
          quantidade?: number | null
          valor_unit?: number | null
          valor_total?: number | null
          produto_id?: string | null
          ligado_por?: string | null
        }
        Update: {
          id?: number
          nota_id?: number
          ordem?: number
          codigo?: string | null
          descricao?: string
          ncm?: string | null
          cfop?: string | null
          unidade?: string | null
          quantidade?: number | null
          valor_unit?: number | null
          valor_total?: number | null
          produto_id?: string | null
          ligado_por?: string | null
        }
        Relationships: []
      }
      fornecedores: {
        Row: { id: number; nome: string; documento: string | null; contato: string | null; telefone: string | null; celular: string | null; email: string | null; site: string | null; cidade: string | null; uf: string | null; materiais: string | null; marcas: string | null; condicoes: string | null; observacoes: string | null; criado_em: string; atualizado_em: string; excluido_em: string | null }
        Insert: { id?: never; nome: string; documento?: string | null; contato?: string | null; telefone?: string | null; celular?: string | null; email?: string | null; site?: string | null; cidade?: string | null; uf?: string | null; materiais?: string | null; marcas?: string | null; condicoes?: string | null; observacoes?: string | null; criado_em?: string; atualizado_em?: string; excluido_em?: string | null }
        Update: { id?: never; nome?: string; documento?: string | null; contato?: string | null; telefone?: string | null; celular?: string | null; email?: string | null; site?: string | null; cidade?: string | null; uf?: string | null; materiais?: string | null; marcas?: string | null; condicoes?: string | null; observacoes?: string | null; criado_em?: string; atualizado_em?: string; excluido_em?: string | null }
        Relationships: []
      }
      representantes: {
        Row: { ativo: boolean; celular: string | null; criado_em: string; email: string | null; id: number; nome: string }
        Insert: { ativo?: boolean; celular?: string | null; criado_em?: string; email?: string | null; id?: never; nome: string }
        Update: { ativo?: boolean; celular?: string | null; criado_em?: string; email?: string | null; id?: never; nome?: string }
        Relationships: []
      }
      prospeccao: {
        Row: {
          id: number
          nome: string
          tipo: string
          uf: string | null
          cidade: string | null
          prioridade: string
          situacao: string
          contato_nome: string | null
          email: string | null
          telefone: string | null
          whatsapp: string | null
          site: string | null
          portal_compras: string | null
          produtos: string | null
          proxima_acao: string | null
          proxima_data: string | null
          observacoes: string | null
          responsavel: string | null
          cliente_id: number | null
          criado_por: string | null
          criado_em: string
          cnpj: string | null
          origem: string
          compras_qtd: number
          compras_valor: number
          ultima_compra: string | null
          enriquecido_em: string | null
          token: string
          descadastrado_em: string | null
          atualizado_em: string
        }
        Insert: {
          id?: number
          nome: string
          tipo?: string
          uf?: string | null
          cidade?: string | null
          prioridade?: string
          situacao?: string
          contato_nome?: string | null
          email?: string | null
          telefone?: string | null
          site?: string | null
          portal_compras?: string | null
          produtos?: string | null
          proxima_acao?: string | null
          proxima_data?: string | null
          observacoes?: string | null
          responsavel?: string | null
          cliente_id?: number | null
          criado_por?: string | null
          criado_em?: string
          cnpj?: string | null
          origem?: string
          compras_qtd?: number
          compras_valor?: number
          ultima_compra?: string | null
          enriquecido_em?: string | null
          token?: string
          descadastrado_em?: string | null
          atualizado_em?: string
        }
        Update: {
          id?: number
          nome?: string
          tipo?: string
          uf?: string | null
          cidade?: string | null
          prioridade?: string
          situacao?: string
          contato_nome?: string | null
          email?: string | null
          telefone?: string | null
          site?: string | null
          portal_compras?: string | null
          produtos?: string | null
          proxima_acao?: string | null
          proxima_data?: string | null
          observacoes?: string | null
          responsavel?: string | null
          cliente_id?: number | null
          criado_por?: string | null
          criado_em?: string
          cnpj?: string | null
          origem?: string
          compras_qtd?: number
          compras_valor?: number
          ultima_compra?: string | null
          enriquecido_em?: string | null
          token?: string
          descadastrado_em?: string | null
          atualizado_em?: string
        }
        Relationships: []
      }
      prospeccao_contatos: {
        Row: {
          id: number
          prospeccao_id: number
          tipo: string
          resumo: string
          criado_por: string | null
          criado_em: string
        }
        Insert: {
          id?: number
          prospeccao_id: number
          tipo?: string
          resumo: string
          criado_por?: string | null
          criado_em?: string
        }
        Update: {
          id?: number
          prospeccao_id?: number
          tipo?: string
          resumo?: string
          criado_por?: string | null
          criado_em?: string
        }
        Relationships: []
      }
      documentos_empresa: {
        Row: {
          id: number
          tipo: string
          nome: string
          emissao: string | null
          validade: string | null
          arquivo: string | null
          arquivo_nome: string | null
          tamanho: number | null
          observacoes: string | null
          aviso_15_em: string | null
          aviso_vencido_em: string | null
          criado_por: string | null
          criado_em: string
          atualizado_em: string
        }
        Insert: {
          id?: number
          tipo: string
          nome: string
          emissao?: string | null
          validade?: string | null
          arquivo?: string | null
          arquivo_nome?: string | null
          tamanho?: number | null
          observacoes?: string | null
          aviso_15_em?: string | null
          aviso_vencido_em?: string | null
          criado_por?: string | null
          criado_em?: string
          atualizado_em?: string
        }
        Update: {
          id?: number
          tipo?: string
          nome?: string
          emissao?: string | null
          validade?: string | null
          arquivo?: string | null
          arquivo_nome?: string | null
          tamanho?: number | null
          observacoes?: string | null
          aviso_15_em?: string | null
          aviso_vencido_em?: string | null
          criado_por?: string | null
          criado_em?: string
          atualizado_em?: string
        }
        Relationships: []
      }
      licitacoes: {
        Row: {
          abertura: string | null
          andamento: string | null
          anotacoes: string | null
          resultados_em: string | null
          checklist: Json
          ano: number
          atualizado_em: string
          cnpj: string
          criado_em: string
          encerramento: string | null
          id: number
          informacao: string | null
          itens: NonNullable<Json>
          link_origem: string | null
          modalidade: string | null
          motivo: string
          municipio: string | null
          numero_controle: string
          objeto: string
          orgao: string | null
          palavras: string[]
          publicado_em: string | null
          sequencial: number
          srp: boolean | null
          status: string
          status_em: string | null
          status_por: string | null
          total_itens: number | null
          uf: string | null
          unidade: string | null
          valor_estimado: number | null
        }
        ComputedFields: never
        Insert: {
          abertura?: string | null
          andamento?: string | null
          anotacoes?: string | null
          resultados_em?: string | null
          checklist?: Json
          ano: number
          atualizado_em?: string
          cnpj: string
          criado_em?: string
          encerramento?: string | null
          id?: never
          informacao?: string | null
          itens?: NonNullable<Json>
          link_origem?: string | null
          modalidade?: string | null
          motivo: string
          municipio?: string | null
          numero_controle: string
          objeto: string
          orgao?: string | null
          palavras?: string[]
          publicado_em?: string | null
          sequencial: number
          srp?: boolean | null
          status?: string
          status_em?: string | null
          status_por?: string | null
          total_itens?: number | null
          uf?: string | null
          unidade?: string | null
          valor_estimado?: number | null
        }
        Update: {
          abertura?: string | null
          andamento?: string | null
          anotacoes?: string | null
          resultados_em?: string | null
          checklist?: Json
          ano?: number
          atualizado_em?: string
          cnpj?: string
          criado_em?: string
          encerramento?: string | null
          id?: never
          informacao?: string | null
          itens?: NonNullable<Json>
          link_origem?: string | null
          modalidade?: string | null
          motivo?: string
          municipio?: string | null
          numero_controle?: string
          objeto?: string
          orgao?: string | null
          palavras?: string[]
          publicado_em?: string | null
          sequencial?: number
          srp?: boolean | null
          status?: string
          status_em?: string | null
          status_por?: string | null
          total_itens?: number | null
          uf?: string | null
          unidade?: string | null
          valor_estimado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "licitacoes_status_por_fkey"
            columns: ["status_por"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      marcas: {
        Row: {
          ativa: boolean
          criado_em: string
          id: number
          multiplicador: number | null
          nome: string
          prioridade: number
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          criado_em?: string
          id?: never
          multiplicador?: number | null
          nome: string
          prioridade?: number
        }
        Update: {
          ativa?: boolean
          criado_em?: string
          id?: never
          multiplicador?: number | null
          nome?: string
          prioridade?: number
        }
        Relationships: []
      }
      movimentos: {
        Row: {
          criado_em: string
          documento: string | null
          grupo: string | null
          id: string
          marca_id: number
          motivo: string | null
          observacoes: string | null
          ocorrido_em: string
          origem_id: string | null
          produto_id: string
          quantidade: number
          responsavel_legado: string | null
          tipo: Database["public"]["Enums"]["tipo_movimento"]
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          documento?: string | null
          grupo?: string | null
          id?: string
          marca_id: number
          motivo?: string | null
          observacoes?: string | null
          ocorrido_em?: string
          origem_id?: string | null
          produto_id: string
          quantidade: number
          responsavel_legado?: string | null
          tipo: Database["public"]["Enums"]["tipo_movimento"]
          usuario_id?: string | null
        }
        Update: {
          criado_em?: string
          documento?: string | null
          grupo?: string | null
          id?: string
          marca_id?: number
          motivo?: string | null
          observacoes?: string | null
          ocorrido_em?: string
          origem_id?: string | null
          produto_id?: string
          quantidade?: number
          responsavel_legado?: string | null
          tipo?: Database["public"]["Enums"]["tipo_movimento"]
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "movimentos_marca_id_fkey"
            columns: ["marca_id"]
            isOneToOne: false
            referencedRelation: "marcas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_valorizado"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_sem_custo"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacoes: {
        Row: {
          criado_em: string
          criado_por: string | null
          id: number
          lida_em: string | null
          pedido_id: number | null
          push_em: string | null
          texto: string
          url: string | null
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por?: string | null
          id?: never
          lida_em?: string | null
          pedido_id?: number | null
          push_em?: string | null
          texto: string
          url?: string | null
          usuario_id: string
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          id?: never
          lida_em?: string | null
          pedido_id?: number | null
          push_em?: string | null
          texto?: string
          url?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamento_itens: {
        Row: {
          aliquota_ipi: number
          aplicacao: string
          codigo_fornecedor: string | null
          custo_com_ipi: number
          custo_jte: number | null
          esconder_ipi: boolean
          sem_arredondar: boolean
          custo_jti: number | null
          desconto: number
          descricao: string
          difal: number
          encargos: number
          entrega: string | null
          id: number
          junta_de_item_id: number | null
          junta_tipo: string | null
          marca: string | null
          material: string
          multiplicador: number
          multiplicador_antes_ajuste: number | null
          orcamento_id: number
          ordem: number
          origem: string
          prazo_entrega_dias: number | null
          preco_com_ipi: number
          preco_fixo: number | null
          produto_id: string | null
          quantidade: number
          unidade: string
        }
        ComputedFields: never
        Insert: {
          aliquota_ipi: number
          aplicacao?: string
          codigo_fornecedor?: string | null
          custo_com_ipi: number
          custo_jte?: number | null
          esconder_ipi?: boolean
          sem_arredondar?: boolean
          custo_jti?: number | null
          desconto?: number
          descricao: string
          difal?: number
          encargos?: number
          entrega?: string | null
          id?: never
          junta_de_item_id?: number | null
          junta_tipo?: string | null
          marca?: string | null
          material?: string
          multiplicador: number
          multiplicador_antes_ajuste?: number | null
          orcamento_id: number
          ordem: number
          origem: string
          prazo_entrega_dias?: number | null
          preco_com_ipi: number
          preco_fixo?: number | null
          produto_id?: string | null
          quantidade: number
          unidade: string
        }
        Update: {
          aliquota_ipi?: number
          aplicacao?: string
          codigo_fornecedor?: string | null
          custo_com_ipi?: number
          custo_jte?: number | null
          esconder_ipi?: boolean
          sem_arredondar?: boolean
          custo_jti?: number | null
          desconto?: number
          descricao?: string
          difal?: number
          encargos?: number
          entrega?: string | null
          id?: never
          junta_de_item_id?: number | null
          junta_tipo?: string | null
          marca?: string | null
          material?: string
          multiplicador?: number
          multiplicador_antes_ajuste?: number | null
          orcamento_id?: number
          ordem?: number
          origem?: string
          prazo_entrega_dias?: number | null
          preco_com_ipi?: number
          preco_fixo?: number | null
          produto_id?: string | null
          quantidade?: number
          unidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "orcamento_itens_junta_de_item_id_fkey"
            columns: ["junta_de_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_resumo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_valorizado"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_sem_custo"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamentos: {
        Row: {
          atual: boolean
          atualizado_em: string
          celular: string | null
          cliente_contribuinte: boolean | null
          cliente_documento: string | null
          cliente_id: number | null
          cliente_ie: string | null
          cliente_nome: string | null
          comissao: number
          condicao_pagamento: string
          contato: string | null
          criado_em: string
          despesas_pct: number | null
          email: string | null
          emitido_em: string
          encargos_no_preco: boolean
          margem_custo: number | null
          margem_por_grupo: boolean
          entrega_cidade: string | null
          entrega_endereco: string | null
          entrega_local: string | null
          entrega_uf: string | null
          finalidade: string
          frete: string
          frete_pct: number | null
          id: number
          importado_de: string | null
          impostos: string
          impostos_removidos: string[]
          modalidade_custo: Database["public"]["Enums"]["modalidade_preco"]
          multiplicador: number
          numero: number
          numero_proposta: string | null
          obra: string | null
          observacoes: string | null
          prazo_entrega: string
          raiz_id: number | null
          representante_id: number | null
          status: Database["public"]["Enums"]["status_orcamento"]
          telefone: string | null
          validade_dias: number
          vendedor_id: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          atual?: boolean
          atualizado_em?: string
          celular?: string | null
          cliente_contribuinte?: boolean | null
          cliente_documento?: string | null
          cliente_id?: number | null
          cliente_ie?: string | null
          cliente_nome?: string | null
          comissao?: number
          condicao_pagamento?: string
          contato?: string | null
          criado_em?: string
          despesas_pct?: number | null
          email?: string | null
          emitido_em?: string
          encargos_no_preco?: boolean
          margem_custo?: number | null
          margem_por_grupo?: boolean
          entrega_cidade?: string | null
          entrega_endereco?: string | null
          entrega_local?: string | null
          entrega_uf?: string | null
          finalidade?: string
          frete?: string
          frete_pct?: number | null
          id?: never
          importado_de?: string | null
          impostos?: string
          impostos_removidos?: string[]
          modalidade_custo?: Database["public"]["Enums"]["modalidade_preco"]
          multiplicador?: number
          numero: number
          numero_proposta?: string | null
          obra?: string | null
          observacoes?: string | null
          prazo_entrega?: string
          raiz_id?: number | null
          representante_id?: number | null
          status?: Database["public"]["Enums"]["status_orcamento"]
          telefone?: string | null
          validade_dias?: number
          vendedor_id?: string
          versao?: number
        }
        Update: {
          atual?: boolean
          atualizado_em?: string
          celular?: string | null
          cliente_contribuinte?: boolean | null
          cliente_documento?: string | null
          cliente_id?: number | null
          cliente_ie?: string | null
          cliente_nome?: string | null
          comissao?: number
          condicao_pagamento?: string
          contato?: string | null
          criado_em?: string
          despesas_pct?: number | null
          email?: string | null
          emitido_em?: string
          encargos_no_preco?: boolean
          margem_custo?: number | null
          margem_por_grupo?: boolean
          entrega_cidade?: string | null
          entrega_endereco?: string | null
          entrega_local?: string | null
          entrega_uf?: string | null
          finalidade?: string
          frete?: string
          frete_pct?: number | null
          id?: never
          importado_de?: string | null
          impostos?: string
          impostos_removidos?: string[]
          modalidade_custo?: Database["public"]["Enums"]["modalidade_preco"]
          multiplicador?: number
          numero?: number
          numero_proposta?: string | null
          obra?: string | null
          observacoes?: string | null
          prazo_entrega?: string
          raiz_id?: number | null
          representante_id?: number | null
          status?: Database["public"]["Enums"]["status_orcamento"]
          telefone?: string | null
          validade_dias?: number
          vendedor_id?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "orcamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_raiz_id_fkey"
            columns: ["raiz_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_raiz_id_fkey"
            columns: ["raiz_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_resumo"
            referencedColumns: ["id"]
          },
        ]
      }
      pedido_eventos: {
        Row: {
          criado_em: string
          de: Database["public"]["Enums"]["etapa_pedido"] | null
          id: number
          para: Database["public"]["Enums"]["etapa_pedido"] | null
          pedido_id: number
          texto: string | null
          tipo: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          de?: Database["public"]["Enums"]["etapa_pedido"] | null
          id?: never
          para?: Database["public"]["Enums"]["etapa_pedido"] | null
          pedido_id: number
          texto?: string | null
          tipo: string
          usuario_id?: string | null
        }
        Update: {
          criado_em?: string
          de?: Database["public"]["Enums"]["etapa_pedido"] | null
          id?: never
          para?: Database["public"]["Enums"]["etapa_pedido"] | null
          pedido_id?: number
          texto?: string | null
          tipo?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pedido_eventos_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      notas_fiscais: {
        Row: {
          id: number
          pedido_id: number
          ambiente: string
          status: string
          numero: number | null
          serie: string
          natureza: string
          emitida_em: string | null
          cliente_nome: string | null
          cliente_documento: string | null
          cliente_ie: string | null
          cliente_endereco: string | null
          cliente_bairro: string | null
          cliente_cidade: string | null
          cliente_uf: string | null
          cliente_cep: string | null
          contribuinte: boolean | null
          condicao_pagamento: string | null
          informacoes: string | null
          valor_produtos: number
          valor_ipi: number
          base_icms: number
          valor_icms: number
          valor_pis: number
          valor_cofins: number
          valor_total: number
          cancelada_em: string | null
          motivo_cancelamento: string | null
          criado_por: string | null
          criado_em: string
        }
        Insert: {
          id?: number
          pedido_id?: number
          ambiente?: string
          status?: string
          numero?: number | null
          serie?: string
          natureza?: string
          emitida_em?: string | null
          cliente_nome?: string | null
          cliente_documento?: string | null
          cliente_ie?: string | null
          cliente_endereco?: string | null
          cliente_bairro?: string | null
          cliente_cidade?: string | null
          cliente_uf?: string | null
          cliente_cep?: string | null
          contribuinte?: boolean | null
          condicao_pagamento?: string | null
          informacoes?: string | null
          valor_produtos?: number
          valor_ipi?: number
          base_icms?: number
          valor_icms?: number
          valor_pis?: number
          valor_cofins?: number
          valor_total?: number
          cancelada_em?: string | null
          motivo_cancelamento?: string | null
          criado_por?: string | null
          criado_em?: string
        }
        Update: {
          id?: number
          pedido_id?: number
          ambiente?: string
          status?: string
          numero?: number | null
          serie?: string
          natureza?: string
          emitida_em?: string | null
          cliente_nome?: string | null
          cliente_documento?: string | null
          cliente_ie?: string | null
          cliente_endereco?: string | null
          cliente_bairro?: string | null
          cliente_cidade?: string | null
          cliente_uf?: string | null
          cliente_cep?: string | null
          contribuinte?: boolean | null
          condicao_pagamento?: string | null
          informacoes?: string | null
          valor_produtos?: number
          valor_ipi?: number
          base_icms?: number
          valor_icms?: number
          valor_pis?: number
          valor_cofins?: number
          valor_total?: number
          cancelada_em?: string | null
          motivo_cancelamento?: string | null
          criado_por?: string | null
          criado_em?: string
        }
        Relationships: []
      }
      notas_fiscais_itens: {
        Row: {
          id: number
          nota_id: number
          ordem: number
          produto_id: string | null
          codigo: string | null
          descricao: string
          ncm: string | null
          cfop: string
          industrializado: boolean
          unidade: string
          quantidade: number
          valor_unitario: number
          valor_produtos: number
          aliquota_ipi: number
          valor_ipi: number
          aliquota_icms: number
          reducao_icms: number
          base_icms: number
          valor_icms: number
          valor_pis: number
          valor_cofins: number
        }
        Insert: {
          id?: number
          nota_id?: number
          ordem?: number
          produto_id?: string | null
          codigo?: string | null
          descricao?: string
          ncm?: string | null
          cfop?: string
          industrializado?: boolean
          unidade?: string
          quantidade?: number
          valor_unitario?: number
          valor_produtos?: number
          aliquota_ipi?: number
          valor_ipi?: number
          aliquota_icms?: number
          reducao_icms?: number
          base_icms?: number
          valor_icms?: number
          valor_pis?: number
          valor_cofins?: number
        }
        Update: {
          id?: number
          nota_id?: number
          ordem?: number
          produto_id?: string | null
          codigo?: string | null
          descricao?: string
          ncm?: string | null
          cfop?: string
          industrializado?: boolean
          unidade?: string
          quantidade?: number
          valor_unitario?: number
          valor_produtos?: number
          aliquota_ipi?: number
          valor_ipi?: number
          aliquota_icms?: number
          reducao_icms?: number
          base_icms?: number
          valor_icms?: number
          valor_pis?: number
          valor_cofins?: number
        }
        Relationships: []
      }
      pedido_notas: {
        Row: {
          id: number
          numero: string
          serie: string | null
          emitida_em: string | null
          valor: number | null
          transportadora: string | null
          destinatario_doc: string | null
          destinatario_nome: string | null
          xml_path: string
          pdf_path: string | null
          criado_por: string | null
          criado_em: string
          pedido_id: number
          chave: string
        }
        Insert: {
          id?: number
          numero?: string
          serie?: string | null
          emitida_em?: string | null
          valor?: number | null
          transportadora?: string | null
          destinatario_doc?: string | null
          destinatario_nome?: string | null
          xml_path?: string
          pdf_path?: string | null
          criado_por?: string | null
          criado_em?: string
          pedido_id?: number
          chave?: string
        }
        Update: {
          id?: number
          numero?: string
          serie?: string | null
          emitida_em?: string | null
          valor?: number | null
          transportadora?: string | null
          destinatario_doc?: string | null
          destinatario_nome?: string | null
          xml_path?: string
          pdf_path?: string | null
          criado_por?: string | null
          criado_em?: string
          pedido_id?: number
          chave?: string
        }
        Relationships: []
      }
      pedido_itens: {
        Row: {
          descricao: string
          fab_inicio: string | null
          fab_mov_id: string | null
          fab_por: string | null
          fab_pronto: string | null
          fab_status: string | null
          id: number
          ordem: number
          pedido_id: number
          produto_id: string | null
          quantidade: number
          situacao: Database["public"]["Enums"]["situacao_item_pedido"]
          unidade: string
        }
        ComputedFields: never
        Insert: {
          descricao: string
          fab_inicio?: string | null
          fab_mov_id?: string | null
          fab_por?: string | null
          fab_pronto?: string | null
          fab_status?: string | null
          id?: never
          ordem: number
          pedido_id: number
          produto_id?: string | null
          quantidade: number
          situacao?: Database["public"]["Enums"]["situacao_item_pedido"]
          unidade: string
        }
        Update: {
          descricao?: string
          fab_inicio?: string | null
          fab_mov_id?: string | null
          fab_por?: string | null
          fab_pronto?: string | null
          fab_status?: string | null
          id?: never
          ordem?: number
          pedido_id?: number
          produto_id?: string | null
          quantidade?: number
          situacao?: Database["public"]["Enums"]["situacao_item_pedido"]
          unidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "pedido_itens_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_valorizado"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_sem_custo"
            referencedColumns: ["id"]
          },
        ]
      }
      pedido_pagamentos: {
        Row: {
          criado_em: string
          criado_por: string | null
          id: number
          numero: number | null
          observacao: string | null
          pedido_id: number
          recebido_em: string | null
          tipo: string
          valor: number
          vencimento: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por?: string | null
          id?: never
          numero?: number | null
          observacao?: string | null
          pedido_id: number
          recebido_em?: string | null
          tipo: string
          valor: number
          vencimento?: string | null
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          id?: never
          numero?: number | null
          observacao?: string | null
          pedido_id?: number
          recebido_em?: string | null
          tipo?: string
          valor?: number
          vencimento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pedido_pagamentos_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      pedidos: {
        Row: {
          destino: string | null
          etapa_desde: string
          financeiro_ok_em: string | null
          financeiro_ok_por: string | null
          atualizado_em: string
          cliente_id: number | null
          cliente_nome: string | null
          codigo_rastreio: string | null
          criado_em: string
          etapa: Database["public"]["Enums"]["etapa_pedido"]
          id: number
          nota_fiscal: string | null
          numero: number
          orcamento_id: number
          prazo_entrega: string | null
          total: number
          transportadora: string | null
          vendedor_id: string
        }
        ComputedFields: never
        Insert: {
          destino?: string | null
          etapa_desde?: string
          financeiro_ok_em?: string | null
          financeiro_ok_por?: string | null
          atualizado_em?: string
          cliente_id?: number | null
          cliente_nome?: string | null
          codigo_rastreio?: string | null
          criado_em?: string
          etapa?: Database["public"]["Enums"]["etapa_pedido"]
          id?: never
          nota_fiscal?: string | null
          numero?: number
          orcamento_id: number
          prazo_entrega?: string | null
          total?: number
          transportadora?: string | null
          vendedor_id: string
        }
        Update: {
          destino?: string | null
          etapa_desde?: string
          financeiro_ok_em?: string | null
          financeiro_ok_por?: string | null
          atualizado_em?: string
          cliente_id?: number | null
          cliente_nome?: string | null
          codigo_rastreio?: string | null
          criado_em?: string
          etapa?: Database["public"]["Enums"]["etapa_pedido"]
          id?: never
          nota_fiscal?: string | null
          numero?: number
          orcamento_id?: number
          prazo_entrega?: string | null
          total?: number
          transportadora?: string | null
          vendedor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pedidos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: true
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: true
            referencedRelation: "orcamentos_resumo"
            referencedColumns: ["id"]
          },
        ]
      }
      convites: {
        Row: { email: string; criado_por: string | null; criado_em: string; usado_em: string | null };
        Insert: { email: string; criado_por?: string | null; criado_em?: string; usado_em?: string | null };
        Update: { email?: string; criado_por?: string | null; criado_em?: string; usado_em?: string | null };
        Relationships: [];
      };
      perfis: {
        Row: {
          ativo: boolean
          atualizado_em: string
          celular: string | null
          criado_em: string
          email: string | null
          id: string
          nome: string
          papel: Database["public"]["Enums"]["papel"]
          proposta_celular: string | null
          proposta_email: string | null
          proposta_modelo: string
          proposta_nome: string | null
          proposta_numero_inicial: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          celular?: string | null
          criado_em?: string
          email?: string | null
          id: string
          nome: string
          papel?: Database["public"]["Enums"]["papel"]
          proposta_celular?: string | null
          proposta_email?: string | null
          proposta_modelo?: string
          proposta_nome?: string | null
          proposta_numero_inicial?: number
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          celular?: string | null
          criado_em?: string
          email?: string | null
          id?: string
          nome?: string
          papel?: Database["public"]["Enums"]["papel"]
          proposta_celular?: string | null
          proposta_email?: string | null
          proposta_modelo?: string
          proposta_nome?: string | null
          proposta_numero_inicial?: number
        }
        Relationships: []
      }
      produtos: {
        Row: {
          ncm: string | null
          ncm_entrada: string | null
          aliquota_ipi: number | null
          apelidos: string[]
          ativo: boolean
          atualizado_em: string
          categoria_id: number | null
          codigo: string
          codigo_original: string | null
          codigo_sap: string | null
          controla_estoque: boolean
          criado_em: string
          descricao: string
          dn: number | null
          em_revisao: boolean
          estoque_minimo: number
          excluido_em: string | null
          id: string
          medida: string | null
          modelo: string | null
          multiplicador: number | null
          obs_revisao: string | null
          pn: string | null
          tipo: string | null
          unidade: string
        }
        ComputedFields: never
        Insert: {
          ncm?: string | null
          ncm_entrada?: string | null
          aliquota_ipi?: number | null
          apelidos?: string[]
          ativo?: boolean
          atualizado_em?: string
          categoria_id?: number | null
          codigo: string
          codigo_original?: string | null
          codigo_sap?: string | null
          controla_estoque?: boolean
          criado_em?: string
          descricao: string
          dn?: number | null
          em_revisao?: boolean
          estoque_minimo?: number
          excluido_em?: string | null
          id?: string
          medida?: string | null
          modelo?: string | null
          multiplicador?: number | null
          obs_revisao?: string | null
          pn?: string | null
          tipo?: string | null
          unidade: string
        }
        Update: {
          ncm?: string | null
          ncm_entrada?: string | null
          aliquota_ipi?: number | null
          apelidos?: string[]
          ativo?: boolean
          atualizado_em?: string
          categoria_id?: number | null
          codigo?: string
          codigo_original?: string | null
          codigo_sap?: string | null
          controla_estoque?: boolean
          criado_em?: string
          descricao?: string
          dn?: number | null
          em_revisao?: boolean
          estoque_minimo?: number
          excluido_em?: string | null
          id?: string
          medida?: string | null
          modelo?: string | null
          multiplicador?: number | null
          obs_revisao?: string | null
          pn?: string | null
          tipo?: string | null
          unidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "produtos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
        ]
      }
      push_inscricoes: {
        Row: {
          aparelho: string | null
          auth: string
          criado_em: string
          endpoint: string
          id: number
          p256dh: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          aparelho?: string | null
          auth: string
          criado_em?: string
          endpoint: string
          id?: never
          p256dh: string
          usuario_id?: string
        }
        Update: {
          aparelho?: string | null
          auth?: string
          criado_em?: string
          endpoint?: string
          id?: never
          p256dh?: string
          usuario_id?: string
        }
        Relationships: []
      }
      reservas: {
        Row: {
          criado_em: string
          criado_por: string | null
          id: number
          marca_id: number
          movimento_id: string | null
          pedido_item_id: number
          produto_id: string
          quantidade: number
          status: Database["public"]["Enums"]["status_reserva"]
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por?: string | null
          id?: never
          marca_id: number
          movimento_id?: string | null
          pedido_item_id: number
          produto_id: string
          quantidade: number
          status?: Database["public"]["Enums"]["status_reserva"]
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          id?: never
          marca_id?: number
          movimento_id?: string | null
          pedido_item_id?: number
          produto_id?: string
          quantidade?: number
          status?: Database["public"]["Enums"]["status_reserva"]
        }
        Relationships: [
          {
            foreignKeyName: "reservas_marca_id_fkey"
            columns: ["marca_id"]
            isOneToOne: false
            referencedRelation: "marcas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservas_movimento_id_fkey"
            columns: ["movimento_id"]
            isOneToOne: false
            referencedRelation: "movimentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservas_pedido_item_id_fkey"
            columns: ["pedido_item_id"]
            isOneToOne: false
            referencedRelation: "pedido_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_valorizado"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_sem_custo"
            referencedColumns: ["id"]
          },
        ]
      }
      tabelas_preco: {
        Row: {
          arquivo: string | null
          condicao_entrega: string | null
          condicao_pagamento: string | null
          emitida_em: string
          id: number
          importada_em: string
          importada_por: string | null
          itens: number
          marca_id: number
          modalidade: Database["public"]["Enums"]["modalidade_preco"]
          registro: string
          validade: string | null
        }
        ComputedFields: never
        Insert: {
          arquivo?: string | null
          condicao_entrega?: string | null
          condicao_pagamento?: string | null
          emitida_em: string
          id?: never
          importada_em?: string
          importada_por?: string | null
          itens?: number
          marca_id: number
          modalidade: Database["public"]["Enums"]["modalidade_preco"]
          registro?: string
          validade?: string | null
        }
        Update: {
          arquivo?: string | null
          condicao_entrega?: string | null
          condicao_pagamento?: string | null
          emitida_em?: string
          id?: never
          importada_em?: string
          importada_por?: string | null
          itens?: number
          marca_id?: number
          modalidade?: Database["public"]["Enums"]["modalidade_preco"]
          registro?: string
          validade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tabelas_preco_marca_id_fkey"
            columns: ["marca_id"]
            isOneToOne: false
            referencedRelation: "marcas"
            referencedColumns: ["id"]
          },
        ]
      }
      tabelas_preco_itens: {
        Row: {
          aplicacao: string | null
          codigo: string
          descricao: string
          figura: string | null
          grupo: string | null
          icms: number | null
          ipi: number
          item_tabela: number | null
          ncm: string | null
          peso: number | null
          preco_com_ipi: number
          preco_com_ipi_esgoto: number | null
          preco_sem_ipi: number
          preco_sem_ipi_esgoto: number | null
          tabela_id: number
          unidade: string
          usina: string | null
        }
        ComputedFields: never
        Insert: {
          aplicacao?: string | null
          codigo: string
          descricao: string
          figura?: string | null
          grupo?: string | null
          icms?: number | null
          ipi: number
          item_tabela?: number | null
          ncm?: string | null
          peso?: number | null
          preco_com_ipi: number
          preco_com_ipi_esgoto?: number | null
          preco_sem_ipi: number
          preco_sem_ipi_esgoto?: number | null
          tabela_id: number
          unidade: string
          usina?: string | null
        }
        Update: {
          aplicacao?: string | null
          codigo?: string
          descricao?: string
          figura?: string | null
          grupo?: string | null
          icms?: number | null
          ipi?: number
          item_tabela?: number | null
          ncm?: string | null
          peso?: number | null
          preco_com_ipi?: number
          preco_com_ipi_esgoto?: number | null
          preco_sem_ipi?: number
          preco_sem_ipi_esgoto?: number | null
          tabela_id?: number
          unidade?: string
          usina?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tabelas_preco_itens_tabela_id_fkey"
            columns: ["tabela_id"]
            isOneToOne: false
            referencedRelation: "tabelas_preco"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tabelas_preco_itens_tabela_id_fkey"
            columns: ["tabela_id"]
            isOneToOne: false
            referencedRelation: "tabelas_vigentes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      compras_a_caminho: {
        Row: {
          a_caminho: number | null
          compras: number[] | null
          produto_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "compra_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_valorizado"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_sem_custo"
            referencedColumns: ["id"]
          },
        ]
      }
      custos_vigentes: {
        Row: {
          custo_com_ipi: number | null
          fonte: string | null
          marca_id: number | null
          produto_id: string | null
          vigente_desde: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "custos_marca_id_fkey"
            columns: ["marca_id"]
            isOneToOne: false
            referencedRelation: "marcas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_valorizado"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_sem_custo"
            referencedColumns: ["id"]
          },
        ]
      }
      disponibilidade: {
        Row: {
          disponivel: number | null
          marca: string | null
          marca_id: number | null
          produto_id: string | null
          reservado: number | null
          saldo: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "movimentos_marca_id_fkey"
            columns: ["marca_id"]
            isOneToOne: false
            referencedRelation: "marcas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_valorizado"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_sem_custo"
            referencedColumns: ["id"]
          },
        ]
      }
      estoque_produtos: {
        Row: {
          ativo: boolean | null
          categoria: string | null
          categoria_id: number | null
          codigo: string | null
          controla_estoque: boolean | null
          descricao: string | null
          dn: number | null
          em_revisao: boolean | null
          estoque_minimo: number | null
          id: string | null
          medida: string | null
          modelo: string | null
          obs_revisao: string | null
          pn: string | null
          por_marca: Json | null
          saldo: number | null
          status: string | null
          tem_marca_negativa: boolean | null
          tipo: string | null
          unidade: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "produtos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
        ]
      }
      estoque_valorizado: {
        Row: {
          ativo: boolean | null
          categoria: string | null
          categoria_id: number | null
          codigo: string | null
          controla_estoque: boolean | null
          descricao: string | null
          dn: number | null
          em_revisao: boolean | null
          estoque_minimo: number | null
          id: string | null
          medida: string | null
          modelo: string | null
          obs_revisao: string | null
          pn: string | null
          por_marca: Json | null
          saldo: number | null
          status: string | null
          tem_marca_negativa: boolean | null
          tipo: string | null
          unidade: string | null
          valor_total: number | null
          valor_unitario: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "produtos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamentos_resumo: {
        Row: {
          atual: boolean | null
          atualizado_em: string | null
          celular: string | null
          cliente_contribuinte: boolean | null
          cliente_documento: string | null
          cliente_id: number | null
          cliente_ie: string | null
          cliente_nome: string | null
          comissao: number | null
          condicao_pagamento: string | null
          contato: string | null
          criado_em: string | null
          email: string | null
          emitido_em: string | null
          encargos_no_preco: boolean | null
          entrega_cidade: string | null
          entrega_endereco: string | null
          entrega_local: string | null
          entrega_uf: string | null
          finalidade: string | null
          frete: string | null
          id: number | null
          impostos: string | null
          modalidade_custo:
            | Database["public"]["Enums"]["modalidade_preco"]
            | null
          multiplicador: number | null
          numero: number | null
          numero_proposta: string | null
          obra: string | null
          observacoes: string | null
          prazo_entrega: string | null
          qtd_itens: number | null
          raiz_id: number | null
          status: Database["public"]["Enums"]["status_orcamento"] | null
          telefone: string | null
          total: number | null
          validade_dias: number | null
          vendedor_id: string | null
          vendedor_nome_perfil: string | null
          versao: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "orcamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_raiz_id_fkey"
            columns: ["raiz_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_raiz_id_fkey"
            columns: ["raiz_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_resumo"
            referencedColumns: ["id"]
          },
        ]
      }
      precos_vigentes: {
        Row: {
          aplicacao: string | null
          codigo: string | null
          descricao: string | null
          emitida_em: string | null
          figura: string | null
          grupo: string | null
          icms: number | null
          ipi: number | null
          item_tabela: number | null
          marca: string | null
          marca_id: number | null
          modalidade: Database["public"]["Enums"]["modalidade_preco"] | null
          ncm: string | null
          peso: number | null
          preco_com_ipi: number | null
          preco_com_ipi_esgoto: number | null
          preco_sem_ipi: number | null
          preco_sem_ipi_esgoto: number | null
          tabela_id: number | null
          unidade: string | null
          usina: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "tabelas_preco_itens_tabela_id_fkey"
            columns: ["tabela_id"]
            isOneToOne: false
            referencedRelation: "tabelas_preco"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tabelas_preco_itens_tabela_id_fkey"
            columns: ["tabela_id"]
            isOneToOne: false
            referencedRelation: "tabelas_vigentes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tabelas_preco_marca_id_fkey"
            columns: ["marca_id"]
            isOneToOne: false
            referencedRelation: "marcas"
            referencedColumns: ["id"]
          },
        ]
      }
      produtos_sem_custo: {
        Row: {
          codigo: string | null
          descricao: string | null
          id: string | null
          unidade: string | null
        }
        ComputedFields: never
        Insert: {
          codigo?: string | null
          descricao?: string | null
          id?: string | null
          unidade?: string | null
        }
        Update: {
          codigo?: string | null
          descricao?: string | null
          id?: string | null
          unidade?: string | null
        }
        Relationships: []
      }
      saldos_marca: {
        Row: {
          marca_id: number | null
          produto_id: string | null
          saldo: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "movimentos_marca_id_fkey"
            columns: ["marca_id"]
            isOneToOne: false
            referencedRelation: "marcas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "estoque_valorizado"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_sem_custo"
            referencedColumns: ["id"]
          },
        ]
      }
      tabelas_vigentes: {
        Row: {
          arquivo: string | null
          condicao_entrega: string | null
          condicao_pagamento: string | null
          emitida_em: string | null
          id: number | null
          importada_em: string | null
          importada_por: string | null
          itens: number | null
          marca_id: number | null
          modalidade: Database["public"]["Enums"]["modalidade_preco"] | null
          registro: string | null
          validade: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "tabelas_preco_marca_id_fkey"
            columns: ["marca_id"]
            isOneToOne: false
            referencedRelation: "marcas"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      gerar_nota_teste: { Args: { ped: number }; Returns: number }
      emitir_nota_teste: { Args: { nf: number }; Returns: number }
      cancelar_nota_teste: { Args: { nf: number; motivo: string }; Returns: undefined }
      ajustar_item_nota: { Args: { item: number; ncm: string; cfop: string; descricao: string }; Returns: undefined }
      ajustar_nota: { Args: { nf: number; natureza: string; condicao: string; informacoes: string; contribuinte: boolean }; Returns: undefined }
      registrar_nota_pedido: {
        Args: {
          ped: number
          chave: string
          numero: string
          serie: string
          emitida_em: string
          valor: number
          transportadora: string
          destinatario_doc: string
          destinatario_nome: string
          xml_path: string
          pdf_path: string
        }
        Returns: number
      }
      apagar_orcamento: { Args: { orc: number }; Returns: number }
      aplicar_custos_tabela: { Args: { tabela: number }; Returns: number }
      aprovar_orcamento: { Args: { orc: number }; Returns: number }
      atualizar_dados_pedido: {
        Args: {
          codigo_rastreio: string
          nota_fiscal: string
          ped: number
          prazo: string
          transportadora: string
        }
        Returns: undefined
      }
      baixar_reservas: { Args: { ped: number }; Returns: number }
      buscar_clientes: {
        Args: { termo: string }
        Returns: {
          atualizado_em: string
          bairro: string | null
          celular: string | null
          cep: string | null
          cidade: string | null
          codigo_legado: string | null
          contato: string | null
          contribuinte_icms: boolean | null
          criado_em: string
          criado_por: string | null
          documento: string | null
          email: string | null
          endereco: string | null
          excluido_em: string | null
          fantasia: string | null
          id: number
          ie: string | null
          razao_social: string
          telefone: string | null
          uf: string | null
          vendedor_legado: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "clientes"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      buscar_estoque: {
        Args: {
          categoria_filtro?: number
          categorias_filtro?: number[]
          filtro?: string
          marca_filtro?: number
          marcas_filtro?: number[]
          ocultar_sem_quantidade?: boolean
          termo?: string
        }
        Returns: {
          ativo: boolean | null
          categoria: string | null
          categoria_id: number | null
          codigo: string | null
          controla_estoque: boolean | null
          descricao: string | null
          dn: number | null
          em_revisao: boolean | null
          estoque_minimo: number | null
          id: string | null
          medida: string | null
          modelo: string | null
          obs_revisao: string | null
          pn: string | null
          por_marca: Json | null
          saldo: number | null
          status: string | null
          tem_marca_negativa: boolean | null
          tipo: string | null
          unidade: string | null
          valor_total: number | null
          valor_unitario: number | null
        }[]
        SetofOptions: {
          from: "*"
          to: "estoque_valorizado"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      buscar_precos: {
        Args: {
          modalidade_filtro?: Database["public"]["Enums"]["modalidade_preco"]
          termo: string
        }
        Returns: {
          aplicacao: string | null
          codigo: string | null
          descricao: string | null
          emitida_em: string | null
          figura: string | null
          grupo: string | null
          icms: number | null
          ipi: number | null
          item_tabela: number | null
          marca: string | null
          marca_id: number | null
          modalidade: Database["public"]["Enums"]["modalidade_preco"] | null
          ncm: string | null
          peso: number | null
          preco_com_ipi: number | null
          preco_com_ipi_esgoto: number | null
          preco_sem_ipi: number | null
          preco_sem_ipi_esgoto: number | null
          tabela_id: number | null
          unidade: string | null
          usina: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "precos_vigentes"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      cancelar_compra: { Args: { compra: number }; Returns: undefined }
      chave_alfanumerica: { Args: { texto: string }; Returns: string }
      comprimento_toco_m: { Args: { descricao: string }; Returns: number }
      conferencia_do_dia: {
        Args: { dia: string }
        Returns: {
          conferido_em: string
          conferido_por_nome: string
          movimentos: number
          observacoes: string
        }[]
      }
      conferir_dia: {
        Args: { dia: string; observacoes?: string }
        Returns: {
          conferido_em: string
          conferido_por: string
          dia: string
          movimentos: number
          observacoes: string | null
          ultimo_movimento_em: string | null
        }
        SetofOptions: {
          from: "*"
          to: "conferencias_dia"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      confirmar_compra: { Args: { compra: number }; Returns: number }
      contribuinte_pela_ie: {
        Args: { documento: string; ie: string; razao: string }
        Returns: boolean
      }
      corrigir_saldo: {
        Args: { motivo: string; produto: string; saldos: Json }
        Returns: number
      }
      criar_compra: {
        Args: {
          fornecedor: string
          itens: Json
          observacoes?: string
          pedido_fornecedor?: string
          previsao?: string
        }
        Returns: number
      }
      criar_orcamento: { Args: { cliente?: number }; Returns: number }
      custos_pela_tabela: {
        Args: { tabela: number }
        Returns: {
          codigo: string
          custo_atual: number
          custo_novo: number
          descricao_tabela: string
          produto: string
          produto_id: string
        }[]
      }
      dados_vendedor_proposta: {
        Args: { vendedor: string }
        Returns: {
          celular: string
          email: string
          modelo: string
          nome: string
        }[]
      }
      definir_item_pedido: {
        Args: {
          item: number
          marca?: number
          nova: Database["public"]["Enums"]["situacao_item_pedido"]
          produto?: string
        }
        Returns: number
      }
      descadastrar_campanha: { Args: { t: string }; Returns: string }
      descadastrar_prospeccao: { Args: { t: string }; Returns: string }
      dia_cuiaba: { Args: { t: string }; Returns: string }
      difal_orcamento: {
        Args: { contribuinte: boolean; uf: string }
        Returns: number
      }
      diferencas_inventario: {
        Args: { inv: number }
        Returns: {
          codigo: string
          contado: number
          descricao: string
          diferenca: number
          marca: string
          marca_id: number
          produto_id: string
          sistema: number
          unidade: string
        }[]
      }
      diferencas_tabela: {
        Args: { tabela: number }
        Returns: {
          codigo: string
          descricao: string
          preco_anterior: number
          preco_novo: number
          situacao: string
          unidade: string
          variacao: number
        }[]
      }
      exigir_vendas: { Args: Record<PropertyKey, never>; Returns: undefined }
      finalizar_inventario: { Args: { inv: number }; Returns: Json }
      flanges_do_tubo: {
        Args: { descricao: string }
        Returns: {
          dn: number
          flanges: number
          pn: number
        }[]
      }
      historico_preco: {
        Args: { codigo_item: string; marca_nome?: string }
        Returns: {
          emitida_em: string
          modalidade: Database["public"]["Enums"]["modalidade_preco"]
          preco_com_ipi: number
          preco_sem_ipi: number
          tabela_id: number
        }[]
      }
      historico_produto: {
        Args: { limite?: number; produto: string }
        Returns: {
          autor: string
          documento: string
          id: string
          marca: string
          motivo: string
          observacoes: string
          ocorrido_em: string
          quantidade: number
          tipo: Database["public"]["Enums"]["tipo_movimento"]
        }[]
      }
      icms_venda_item: {
        Args: { cfg: Json; descricao: string }
        Returns: number
      }
      icms_venda_item_uf: {
        Args: { cfg: Json; descricao: string; uf: string }
        Returns: number
      }
      importar_planilha_estoque: {
        Args: { arquivo: string; hash: string; itens: Json }
        Returns: Json
      }
      importar_tabela_preco: {
        Args: { itens: Json; meta: Json }
        Returns: number
      }
      inventario_aberto: { Args: { inv: number }; Returns: boolean }
      ipi_venda_item: {
        Args: { cfg: Json; descricao: string }
        Returns: number
      }
      lancar_movimentos: {
        Args: {
          documento?: string
          itens: Json
          motivo?: string
          observacoes?: string
          tipo: Database["public"]["Enums"]["tipo_movimento"]
        }
        Returns: string[]
      }
      lancar_offline: {
        Args: {
          chave: string
          documento?: string
          itens: Json
          motivo?: string
          ocorrido_em?: string
          tipo: Database["public"]["Enums"]["tipo_movimento"]
        }
        Returns: string[]
      }
      marcar_licitacao: {
        Args: { lic: number; novo: string }
        Returns: undefined
      }
      minha_sessao: {
        Args: Record<PropertyKey, never>
        Returns: {
          ativo: boolean
          avisos: number
          nome: string
          papel: Database["public"]["Enums"]["papel"]
        }[]
      }
      minhas_pendencias: {
        Args: Record<PropertyKey, never>
        Returns: {
          detalhe: string
          href: string
          prioridade: number
          rotulo: string
          tipo: string
          titulo: string
          tom: string
        }[]
      }
      montar_campanha_destinatarios: {
        Args: Record<PropertyKey, never>
        Returns: {
          clientes: number
          emails: number
          vendedor: string
        }[]
      }
      movimentos_do_dia: {
        Args: { dia: string }
        Returns: {
          autor: string
          codigo: string
          descricao: string
          documento: string
          grupo: string
          id: string
          marca: string
          motivo: string
          ocorrido_em: string
          quantidade: number
          tipo: Database["public"]["Enums"]["tipo_movimento"]
          unidade: string
        }[]
      }
      mudar_desconto_compra: {
        Args: { compra: number; desconto: number }
        Returns: number
      }
      mudar_desconto_item: {
        Args: { desconto: number | null; item: number }
        Returns: number
      }
      voltar_pedido_para_orcamento: {
        Args: { ped: number }
        Returns: number
      }
      definir_ncm_entrada: {
        Args: { produto: string; ncm: string }
        Returns: undefined
      }
      registrar_nota_compra: {
        Args: { nota: Json; itens: Json }
        Returns: Json
      }
      ligar_item_nota_compra: {
        Args: { item: number; produto: string }
        Returns: number
      }
      definir_ncm_produto: {
        Args: { produto: string; ncm: string }
        Returns: undefined
      }
      fabrica_item: {
        Args: { item: number; acao: string; tubo?: string; marca?: number; metros?: number }
        Returns: undefined
      }
      financeiro_conferir_pedido: {
        Args: { ped: number; texto?: string }
        Returns: undefined
      }
      definir_destino_pedido: {
        Args: { ped: number; novo: string }
        Returns: undefined
      }
      avisar_pedidos_atrasados: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      pegar_pushes_robo: {
        Args: Record<PropertyKey, never>
        Returns: {
          auth: string
          endpoint: string
          notificacao_id: number
          p256dh: string
          pedido_id: number
          texto: string
          url: string
        }[]
      }
      mudar_etapa_pedido: {
        Args: {
          codigo_rastreio?: string
          nota_fiscal?: string
          para: Database["public"]["Enums"]["etapa_pedido"]
          ped: number
          texto?: string
          transportadora?: string
        }
        Returns: undefined
      }
      nome_etapa: {
        Args: { e: Database["public"]["Enums"]["etapa_pedido"] }
        Returns: string
      }
      nomes_usuarios: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          nome: string
        }[]
      }
      normalizar: { Args: { texto: string }; Returns: string }
      notificar: {
        Args: { ped: number; tambem_estoque?: boolean; txt: string }
        Returns: undefined
      }
      nova_versao_orcamento: { Args: { orc: number }; Returns: number }
      numerar_pedido_compra: {
        Args: { compra: number; desconto?: number }
        Returns: number
      }
      orcamento_editavel: { Args: { orc: number }; Returns: boolean }
      painel: { Args: { mes?: string }; Returns: Json }
      estoque_itens_orcamento: {
        Args: { orc: number }
        Returns: {
          item_id: number
          produto_id: string
          codigo: string
          saldo: number
          disponivel: number
        }[]
      }
      pam_pintadas: {
        Args: { codigos: string[]; modalidade?: string }
        Returns: {
          codigo_sp: string
          codigo: string
          descricao: string
          preco_com_ipi: number
          ipi: number
        }[]
      }
      papel_atual: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["papel"]
      }
      pegar_pushes_pendentes: {
        Args: Record<PropertyKey, never>
        Returns: {
          auth: string
          endpoint: string
          notificacao_id: number
          p256dh: string
          pedido_id: number
          texto: string
          url: string
        }[]
      }
      pode_mexer_orcamento: { Args: { orc: number }; Returns: boolean }
      preco_tabela_na_unidade: {
        Args: {
          descricao: string
          preco: number
          unidade_produto: string
          unidade_tabela: string
        }
        Returns: number
      }
      produto_flange: { Args: { dn: number; pn: number }; Returns: string }
      proximo_numero_proposta: { Args: { vendedor: string }; Returns: number }
      reavaliar_revisao: { Args: { produto: string }; Returns: boolean }
      anexar_nota_compra: { Args: { compra: number; nota: Json }; Returns: number }
      remover_nota_compra: { Args: { nota: number }; Returns: undefined }
      desfazer_entrada_compra: { Args: { compra: number; nota: string }; Returns: number }
      receber_compra: {
        Args: { compra: number; itens: Json; nota: string }
        Returns: number
      }
      registrar_licitacoes: { Args: { lote: Json }; Returns: number }
      salvar_acompanhamento_licitacao: {
        Args: { lic: number; nova_checklist: Json; novas_anotacoes: string | null; novo_andamento: string | null }
        Returns: undefined
      }
      remover_inscricao_push: { Args: { ep: string }; Returns: undefined }
      reservar: {
        Args: {
          item: number
          marca?: number
          produto: string
          quantidade: number
        }
        Returns: number
      }
      resumo_diferencas_tabela: { Args: { tabela: number }; Returns: Json }
      resumo_estoque: { Args: Record<PropertyKey, never>; Returns: Json }
      salvar_meus_dados_proposta: {
        Args: { celular: string; email: string; modelo: string; nome: string }
        Returns: undefined
      }
      sinal_movimento: {
        Args: { t: Database["public"]["Enums"]["tipo_movimento"] }
        Returns: number
      }
      sugestao_pedido_pam: {
        Args: Record<PropertyKey, never>
        Returns: {
          a_caminho: number
          codigo: string
          codigo_sap: string
          descricao: string
          estoque_minimo: number
          figura: string
          pn: string
          preco_tabela: number
          produto_id: string
          saldo: number
          unidade: string
        }[]
      }
      tem_papel: {
        Args: { papeis: Database["public"]["Enums"]["papel"][] }
        Returns: boolean
      }
      transferir_entre_marcas: {
        Args: {
          marca_destino: number
          marca_origem: number
          motivo: string
          produto: string
          quantidade: number
        }
        Returns: string
      }
      vendedores: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          nome: string
        }[]
      }
    }
    Enums: {
      etapa_pedido:
        | "VENDIDO"
        | "CONFERENCIA"
        | "FABRICACAO"
        | "PALETIZADO"
        | "CONFIRMADO"
        | "PAGO"
        | "ENVIADO"
        | "ENTREGUE"
        | "CANCELADO"
      modalidade_preco: "CIF" | "FOB"
      papel:
        | "admin"
        | "gerente"
        | "vendas"
        | "estoque"
        | "fabrica"
        | "financeiro"
        | "logistica"
        | "leitura"
      situacao_item_pedido: "PENDENTE" | "ESTOQUE" | "ENCOMENDAR" | "FABRICAR"
      status_compra:
        | "RASCUNHO"
        | "PEDIDO"
        | "PARCIAL"
        | "RECEBIDA"
        | "CANCELADA"
      status_inventario: "ABERTO" | "FINALIZADO" | "CANCELADO"
      status_orcamento:
        | "RASCUNHO"
        | "ENVIADO"
        | "APROVADO"
        | "PERDIDO"
        | "CANCELADO"
      status_reserva: "ATIVA" | "BAIXADA" | "CANCELADA"
      tipo_movimento:
        | "INICIAL"
        | "ENTRADA"
        | "SAIDA"
        | "AJUSTE_ENTRADA"
        | "AJUSTE_SAIDA"
        | "TRANSF_ENTRADA"
        | "TRANSF_SAIDA"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      etapa_pedido: [
        "VENDIDO",
        "CONFERENCIA",
        "FABRICACAO",
        "PALETIZADO",
        "CONFIRMADO",
        "PAGO",
        "ENVIADO",
        "ENTREGUE",
        "CANCELADO",
      ],
      modalidade_preco: ["CIF", "FOB"],
      papel: [
        "admin",
        "gerente",
        "vendas",
        "estoque",
        "fabrica",
        "financeiro",
        "logistica",
        "leitura",
      ],
      situacao_item_pedido: ["PENDENTE", "ESTOQUE", "ENCOMENDAR", "FABRICAR"],
      status_compra: ["RASCUNHO", "PEDIDO", "PARCIAL", "RECEBIDA", "CANCELADA"],
      status_inventario: ["ABERTO", "FINALIZADO", "CANCELADO"],
      status_orcamento: [
        "RASCUNHO",
        "ENVIADO",
        "APROVADO",
        "PERDIDO",
        "CANCELADO",
      ],
      status_reserva: ["ATIVA", "BAIXADA", "CANCELADA"],
      tipo_movimento: [
        "INICIAL",
        "ENTRADA",
        "SAIDA",
        "AJUSTE_ENTRADA",
        "AJUSTE_SAIDA",
        "TRANSF_ENTRADA",
        "TRANSF_SAIDA",
      ],
    },
  },
} as const
