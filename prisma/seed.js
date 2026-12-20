// Dados iniciais do Conect60+.  Rode com:  npm run db:seed
// Pode rodar quantas vezes quiser: o conteúdo só é criado se o banco estiver vazio.
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { gerarHash } = require('../src/utils/senha');
const conteudo = require('./conteudo.json');

const prisma = new PrismaClient();

const AULAS_DESTAQUE = [
  ['Alongamento diário', '10 min'],
  ['Equilíbrio em pé', '8 min'],
  ['Fortalecimento', '12 min'],
  ['Respiração', '6 min']
];

// Perfis de demonstração (aparecem com o selo "Perfil de demonstração"; apague no painel admin quando tiver profissionais reais)
const DEMO = [
  { nome: 'Dra. Helena Duarte', email: 'helena@demo.conect60.invalid', titulo: 'Fisioterapeuta · Gerontologia',
    resumo: 'Atua com exercícios leves de alongamento e equilíbrio para a terceira idade, sempre respeitando o ritmo de cada aluno.',
    aulas: [['Alongamento diário', '10 min'], ['Equilíbrio em pé', '8 min']] },
  { nome: 'Dra. Camila Rocha', email: 'camila@demo.conect60.invalid', titulo: 'Fisioterapeuta · Prevenção e mobilidade',
    resumo: 'Foco em mobilidade das articulações e prevenção de quedas, com aulas curtas para fazer em casa.',
    aulas: [['Fortalecimento', '12 min'], ['Mobilidade de ombros e tornozelos', '7 min']] },
  { nome: 'Dra. Marina Teixeira', email: 'marina@demo.conect60.invalid', titulo: 'Fisioterapeuta · Respiração e relaxamento',
    resumo: 'Trabalha respiração, postura e relaxamento para aliviar tensões e melhorar o bem-estar no dia a dia.',
    aulas: [['Respiração', '6 min'], ['Relaxamento do corpo', '6 min']] }
];

async function conteudoInicial() {
  if (await prisma.categoria.count() > 0) return console.log('Conteúdo já existe: nada a fazer.');

  for (const [i, c] of conteudo.categorias.entries()) {
    const cat = await prisma.categoria.create({ data: { nome: c.nome, slug: c.slug, descricao: c.descricao, imagem: c.imagem, ordem: i } });
    for (const [k, e] of c.exercicios.entries()) {
      await prisma.exercicio.create({ data: { categoriaId: cat.id, nome: e.nome, duracao: e.duracao, nivel: e.nivel, passos: e.passos, ordem: k } });
    }
  }
  for (const [i, [titulo, duracao]] of AULAS_DESTAQUE.entries()) {
    await prisma.aula.create({ data: { titulo, duracao, destaque: true, ordem: i } });
  }
  for (const d of DEMO) {
    const pro = await prisma.usuario.create({ data: { nome: d.nome, email: d.email, titulo: d.titulo, resumo: d.resumo, pro: true, demo: true } });
    for (const [titulo, duracao] of d.aulas) await prisma.aula.create({ data: { titulo, duracao, profissionalId: pro.id } });
  }
  console.log('Conteúdo inicial criado: categorias, exercícios, aulas e perfis de demonstração.');
}

async function administrador() {
  const telefone = String(process.env.ADMIN_TELEFONE || '').replace(/\D/g, '');
  const senha = process.env.ADMIN_SENHA || '';
  if (!telefone || !senha) return console.log('ADMIN_TELEFONE/ADMIN_SENHA não definidos: nenhum administrador criado.');
  if (senha.length < 8) return console.log('ADMIN_SENHA precisa ter pelo menos 8 caracteres: administrador NÃO criado.');

  const existente = await prisma.usuario.findUnique({ where: { telefone } });
  if (existente) {
    if (!existente.admin) await prisma.usuario.update({ where: { id: existente.id }, data: { admin: true } });
    return console.log('Administrador já existe (a senha não foi alterada).');
  }
  await prisma.usuario.create({
    data: { nome: process.env.ADMIN_NOME || 'Administração Conect60+', telefone, senhaHash: await gerarHash(senha), admin: true }
  });
  console.log('Administrador criado. Entre no site com o telefone e a senha do .env e abra /admin');
}

conteudoInicial()
  .then(administrador)
  .catch(e => { console.error('Erro no seed:', e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
