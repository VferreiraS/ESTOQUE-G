// v198: checkout vira "Em breve" (sem Pagar/estados falsos) + furos das regras fechados.
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..');
const ler = p => fs.readFileSync(path.join(raiz, p), 'utf8');
const checkout = ler('landing/checkout.html');
const landing = ler('landing/index.html');
const rules = ler('firestore.rules');
const aux = ler('app/js/plano-aux.js');
const v136 = ler('app/js/v136.js');
const termos = ler('termos.html');
const priv = ler('privacidade.html');
let ok = 0, total = 0;
function t(nome, cond) { total++; if (cond) ok++; else console.error('FALHOU:', nome); }

// Página Em breve
t('checkout em breve', checkout.includes('em estudo') && checkout.includes('Ainda não há planos à venda'));
t('sem botao Pagar', !checkout.includes('Pagar'));
t('sem estados via URL', !checkout.includes('estado=') && !checkout.includes('Pagamento confirmado'));
t('sem formulario', !checkout.includes('<form') && !checkout.includes('<input'));
t('sem preco', !checkout.includes('[preço pendente]') && !checkout.includes('R$'));
t('titulo corrigido', checkout.includes('funciona mesmo sem internet') && !checkout.includes('sem papel e sem internet'));
t('mesmo estilo landing', checkout.includes('brand/opcao-a.svg') && checkout.includes('media/logo-3d.webp') && checkout.includes('marquee-item'));
t('volta landing/app', checkout.includes('href="./"') && checkout.includes('href="../"'));
t('landing link Em breve', landing.includes('href="checkout.html"') && landing.includes('>Em breve</a>'));
t('landing sem promessa falsa', !landing.includes('Nuvem só com dado cifrado') && landing.includes('perfil da equipe ficam no Firebase'));

// Regras
t('revogados existe', rules.includes('match /revogados/{uid}'));
t('temAcesso barra revogado', /function temAcesso[\s\S]*?!revogado\(loja, request\.auth\.uid\)/.test(rules));
t('acesso nao recria revogado', rules.includes("uid != '_raiz' && isOwner(uid) && !revogado(loja, uid)"));
t('gestor apaga acesso alheio', rules.includes("allow delete: if uid != '_raiz' && (isOwner(uid) || souGestorLoja(loja)"));
t('membros exige acesso', rules.includes('isOwner(uid) && isLojaId(loja) && temAcesso(loja) && isValidMembro'));
t('fixada nao auxiliar', (rules.match(/fixada[\s\S]*?!nivelAux\(loja\)/g) || []).length >= 1 && rules.includes("!nivelAux(loja) && doc == 'atual' && isValidFixada"));
t('papeis so gestor da loja', rules.includes('temAcesso(loja) && souGestorLoja(loja) &&\n          request.resource.data.keys()') && !rules.includes('(isVerif() || souGestorLoja(loja))'));
t('verificados sem listagem publica', rules.includes('allow get: if isAuthenticated();') && rules.includes('allow list: if isRobot();') && !/match \/verificados\/\{uid\} \{\s*allow read: if true/.test(rules));
t('entrada apagavel pelo destinatario', rules.includes("request.auth.token.email.lower() == email) ||"));
t('app apaga entrada apos entrar', v136.includes("collection('entradas').doc(u.email.toLowerCase()).delete()"));
t('app revogar acesso', aux.includes('auxRevoke') && aux.includes("collection('revogados')"));
t('textos sem loja 99/interna', !termos.includes('loja 99') && !termos.includes('ferramenta interna') && !priv.includes('(loja 99)') && !priv.includes('contrato de trabalho'));

console.log(`v198_test: ${ok}/${total} ok`);
process.exit(ok === total ? 0 : 1);
