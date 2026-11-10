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
      normalizar: { Args: { texto: string }; Returns: string }
      papel_atual: {
        Args: never
        Returns: Database["public"]["Enums"]["papel"]
      }
      resumo_estoque: { Args: never; Returns: Json }
      sinal_movimento: {
        Args: { t: Database["public"]["Enums"]["tipo_movimento"] }
        Returns: number
      }
      tem_papel: {
        Args: { papeis: Database["public"]["Enums"]["papel"][] }
        Returns: boolean
      }
    }
    Enums: {
      papel:
        | "admin"
        | "gerente"
        | "vendas"
        | "estoque"
        | "financeiro"
        | "logistica"
        | "leitura"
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
      papel: [
        "admin",
        "gerente",
        "vendas",
        "estoque",
        "financeiro",
        "logistica",
        "leitura",
      ],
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

