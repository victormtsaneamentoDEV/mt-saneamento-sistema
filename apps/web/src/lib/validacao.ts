export interface EstadoForm {
  erro?: string;
  erros?: Record<string, string>;
  sucesso?: string;
  valores?: Record<string, string>;
}

export interface DadosCadastro {
  nome: string;
  celular: string;
  email: string;
  senha: string;
}

/** Só dígitos; aceita com ou sem +55. Celular BR: DDD + 9 dígitos começando com 9. */
export function normalizarCelular(v: string): string | null {
  let d = v.replace(/\D/g, "");
  if (d.length === 13 && d.startsWith("55")) d = d.slice(2);
  if (d.length !== 11 || d[2] !== "9") return null;
  return d;
}

/** "65999990000" → "(65) 99999-0000". */
export function formatarCelular(d: string): string {
  return d.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
}

export function validarCadastro(
  e: DadosCadastro,
): { ok: true; dados: DadosCadastro } | { ok: false; erros: Record<string, string> } {
  const erros: Record<string, string> = {};
  const nome = e.nome.trim().replace(/\s+/g, " ");
  const email = e.email.trim().toLowerCase();
  const celular = normalizarCelular(e.celular);

  if (nome.length < 3) erros.nome = "Informe seu nome.";
  if (!celular) erros.celular = "Celular com DDD, ex.: (65) 99999-0000.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) erros.email = "E-mail inválido.";
  if (e.senha.length < 8) erros.senha = "A senha precisa ter pelo menos 8 caracteres.";

  if (Object.keys(erros).length) return { ok: false, erros };
  return { ok: true, dados: { nome, email, celular: formatarCelular(celular!), senha: e.senha } };
}

/** Mensagens do Supabase Auth em português. */
export function traduzirErroAuth(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("database error saving new user") || m.includes("cadastro_so_por_convite"))
    return "Este e-mail não foi convidado. Peça ao administrador para liberar o seu e-mail e tente de novo.";
  if (m.includes("invalid login credentials")) return "E-mail ou senha incorretos.";
  if (m.includes("email not confirmed")) return "Confirme seu e-mail antes de entrar (veja a caixa de entrada e o spam).";
  if (m.includes("already registered") || m.includes("already been registered")) return "Este e-mail já tem cadastro. Use \"Entrar\".";
  if (m.includes("rate limit") || m.includes("too many")) return "Muitas tentativas. Espere alguns minutos e tente de novo.";
  if (m.includes("password")) return "Senha fraca: use pelo menos 8 caracteres.";
  return "Não deu certo. Tente de novo.";
}
