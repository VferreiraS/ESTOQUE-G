// v197: página de checkout no estilo da landing (simulada, nada cobra).
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..');
const checkout = fs.readFileSync(path.join(raiz, 'landing/checkout.html'), 'utf8');
const landing = fs.readFileSync(path.join(raiz, 'landing/index.html'), 'utf8');
let ok = 0, total = 0;
function t(nome, cond) { total++; if (cond) { ok++; } else { console.error('FALHOU:', nome); } }

t('cabecalho StoK + ESTOQUE 99', checkout.includes('brand-name') && checkout.includes('ESTOQUE 99'));
t('reusa logo da landing', checkout.includes('brand/opcao-a.svg'));
t('reusa logo 3D da landing', checkout.includes('media/logo-3d.webp'));
t('preco placeholder claro', checkout.includes('[preço pendente]'));
t('plano 30 dias pix/cartao', checkout.includes('30 dias pré-pagos') && checkout.includes('Pix ou cartão'));
t('formulario loja/responsavel/email/whats', ['id="loja"', 'id="responsavel"', 'id="email"', 'id="whats"'].every(x => checkout.includes(x)));
t('selecao pix/cartao', checkout.includes('value="pix"') && checkout.includes('value="cartao"'));
t('nunca coleta cartao', !/numero.*cartao|card-number|cc-number/i.test(checkout) && checkout.includes('nunca coleta'));
t('botao pagar estilo landing', checkout.includes('btn-primary') && checkout.includes('Pagar'));
t('estados visuais', ['confirmando', 'pago', 'recusado', 'vencido'].every(e => checkout.includes(e)));
t('nada cobra de verdade', checkout.includes('nenhum valor foi cobrado') && !/mercadopago\.com|init_point\s*=|fetch\(/.test(checkout.replace(/\/\/[^\n]*/g, '')));
t('ponto de integracao marcado', checkout.includes('INTEGRAÇÃO (pendente)'));
t('foco visivel e reduced-motion', checkout.includes(':focus-visible') && checkout.includes('prefers-reduced-motion'));
t('alvos 44px+', checkout.includes('min-height:44px') && checkout.includes('min-height:52px'));
t('marquee da landing', checkout.includes('marquee-item'));
t('landing linka checkout', landing.includes('href="checkout.html"') && landing.includes('Assinar'));
t('checkout volta pra landing/app', checkout.includes('href="./"') && checkout.includes('href="../"'));

console.log(`v197_test: ${ok}/${total} ok`);
process.exit(ok === total ? 0 : 1);
