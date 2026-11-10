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
      categorias: {
        Row: {
          criado_em: string
          id: number
          nome: string
        }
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
      conferencias_dia: {
        Row: {
          conferido_em: string
          conferido_por: string
          dia: string
          movimentos: number
          observacoes: string | null
          ultimo_movimento_em: string | null
        }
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
          valor: Json
        }
        Insert: {
          atualizado_em?: string
          chave: string
          descricao?: string | null
          valor: Json
        }
        Update: {
          atualizado_em?: string
          chave?: string
          descricao?: string | null
          valor?: Json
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
        ]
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
      marcas: {
        Row: {
          ativa: boolean
          criado_em: string
          id: number
          multiplicador: number | null
          nome: string
          prioridade: number
        }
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
        ]
      }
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
        }
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          celular?: string | null
          criado_em?: string
          email?: string | null
          id: string
          nome: string
          papel?: Database["public"]["Enums"]["papel"]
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
        }
        Relationships: []
      }
      produtos: {
        Row: {
          aliquota_ipi: number | null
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
          tipo: string | null
          unidade: string
        }
        Insert: {
          aliquota_ipi?: number | null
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
          tipo?: string | null
          unidade: string
        }
        Update: {
          aliquota_ipi?: number | null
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
          preco_sem_ipi: number
          tabela_id: number
          unidade: string
          usina: string | null
        }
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
          preco_sem_ipi: number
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
          preco_sem_ipi?: number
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
      custos_vigentes: {
        Row: {
          custo_com_ipi: number | null
          fonte: string | null
          marca_id: number | null
          produto_id: string | null
          vigente_desde: string | null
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
          por_marca: Json | null
          saldo: number | null
          status: string | null
          tem_marca_negativa: boolean | null
          tipo: string | null
          unidade: string | null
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
          por_marca: Json | null
          saldo: number | null
          status: string | null
          tem_marca_negativa: boolean | null
          tipo: string | null
          unidade: string | null
          valor_total: number | null
          valor_unitario: number | null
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
          preco_sem_ipi: number | null
          tabela_id: number | null
          unidade: string | null
          usina: string | null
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
          {
            foreignKeyName: "tabelas_preco_marca_id_fkey"
            columns: ["marca_id"]
            isOneToOne: false
            referencedRelation: "marcas"
            referencedColumns: ["id"]
          },
        ]
      }
      saldos_marca: {
        Row: {
          marca_id: number | null
          produto_id: string | null
          saldo: number | null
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
      buscar_estoque: {
        Args: { categoria_filtro?: number; filtro?: string; termo?: string }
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
          preco_sem_ipi: number | null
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
      dia_cuiaba: { Args: { t: string }; Returns: string }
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
      finalizar_inventario: { Args: { inv: number }; Returns: Json }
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
      importar_tabela_preco: {
        Args: { itens: Json; meta: Json }
        Returns: number
      }
      inventario_aberto: { Args: { inv: number }; Returns: boolean }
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
      normalizar: { Args: { texto: string }; Returns: string }
      papel_atual: {
        Args: never
        Returns: Database["public"]["Enums"]["papel"]
      }
      resumo_diferencas_tabela: { Args: { tabela: number }; Returns: Json }
      resumo_estoque: { Args: never; Returns: Json }
      sinal_movimento: {
        Args: { t: Database["public"]["Enums"]["tipo_movimento"] }
        Returns: number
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
    }
    Enums: {
      modalidade_preco: "CIF" | "FOB"
      papel:
        | "admin"
        | "gerente"
        | "vendas"
        | "estoque"
        | "financeiro"
        | "logistica"
        | "leitura"
      status_inventario: "ABERTO" | "FINALIZADO" | "CANCELADO"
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
      modalidade_preco: ["CIF", "FOB"],
      papel: [
        "admin",
        "gerente",
        "vendas",
        "estoque",
        "financeiro",
        "logistica",
        "leitura",
      ],
      status_inventario: ["ABERTO", "FINALIZADO", "CANCELADO"],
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

