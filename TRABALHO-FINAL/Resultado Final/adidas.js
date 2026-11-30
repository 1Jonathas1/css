document.addEventListener('DOMContentLoaded', () => {

    // 1. Busca (só roda se existir .search na página)
    const searchInput = document.querySelector('.search');
    const cards = document.querySelectorAll('.product-card');

    if (searchInput) {
        searchInput.addEventListener('input', () => {
            const termo = searchInput.value.toLowerCase().trim();
            cards.forEach(card => {
                const texto = ((card.dataset.name || '') + ' ' + (card.dataset.type || '')).toLowerCase();
                card.style.display = (termo === '' || texto.includes(termo)) ? '' : 'none';
            });
        });
    }

    // Conversão segura de preço ("229.99", "229,99" ou "1.299,90")
    function parsePreco(rawPrice) {
        const limpo = String(rawPrice || '0').replace(/[^\d.,]/g, '').trim();
        if (!limpo) return 0;

        if (limpo.includes(',') && limpo.includes('.')) {
            return parseFloat(limpo.replace(/\./g, '').replace(',', '.')) || 0;
        }
        if (limpo.includes(',')) {
            return parseFloat(limpo.replace(',', '.')) || 0;
        }
        return parseFloat(limpo) || 0;
    }

    function formatBRL(valor) {
        return 'R$ ' + Number(valor || 0).toFixed(2).replace('.', ',');
    }

    // 2. Carrinho (salvo no localStorage)
    let cart = JSON.parse(localStorage.getItem('adidasCart')) || [];

    const cartCount = document.getElementById('cart-count');
    const cartPanel = document.getElementById('cart-panel');
    const cartItems = document.getElementById('cart-items');
    const cartTotal = document.getElementById('cart-total');

    function saveAndRender() {
        localStorage.setItem('adidasCart', JSON.stringify(cart));
        updateCartUI();
    }

    function updateCartUI() {
        const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
        if (cartCount) cartCount.textContent = totalQty;

        if (!cartItems || !cartTotal) return;

        if (cart.length === 0) {
            cartItems.innerHTML = '<p style="text-align:center; padding:40px 0; color:#888;">Carrinho vazio</p>';
            cartTotal.textContent = '';
            return;
        }

        let html = '';
        let total = 0;

        cart.forEach((item, index) => {
            const subtotal = item.price * item.qty;
            total += subtotal;
            html += `
                <div class="cart-item">
                    <div>
                        <strong>${item.name}</strong><br>
                        <small>${formatBRL(item.price)} × ${item.qty}</small>
                    </div>
                    <div>
                        <button type="button" onclick="changeQty(${index}, -1)">-</button>
                        <button type="button" onclick="changeQty(${index}, 1)">+</button>
                        <button type="button" onclick="removeItem(${index})">×</button>
                    </div>
                </div>
            `;
        });

        cartItems.innerHTML = html;
        cartTotal.textContent = 'Total: ' + formatBRL(total);
    }

    window.changeQty = (index, delta) => {
        cart[index].qty += delta;
        if (cart[index].qty <= 0) cart.splice(index, 1);
        saveAndRender();
    };

    window.removeItem = (index) => {
        cart.splice(index, 1);
        saveAndRender();
    };

    function addToCart(card) {
        const name = card.dataset.name || card.querySelector('.product-name')?.textContent?.trim();
        const rawPrice = card.dataset.price || card.querySelector('.product-price')?.textContent || '0';
        const price = parsePreco(rawPrice);

        if (!name || Number.isNaN(price)) return;

        const existing = cart.find(item => item.name === name);
        if (existing) existing.qty++;
        else cart.push({ name, price, qty: 1 });

        saveAndRender();
    }

    document.querySelectorAll('.btn-add').forEach(btn => {
        btn.addEventListener('click', () => {
            const card = btn.closest('.product-card');
            if (!card) return;
            addToCart(card);
            btn.textContent = 'Adicionado ✓';
            setTimeout(() => btn.textContent = 'Adicionar', 800);
        });
    });

    // 3. Modal de descrição ao clicar em "Comprar"
    const modal = document.getElementById('product-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalCategory = document.getElementById('modal-category');
    const modalPrice = document.getElementById('modal-price');
    const modalDesc = document.getElementById('modal-desc');
    const modalMedia = document.getElementById('modal-media');
    const modalQtyEl = document.getElementById('modal-qty');
    let produtoSelecionado = null;
    let qtdModal = 1;

    function abrirModalCompra(card) {
        if (!modal || !card) return;

        const name = card.dataset.name || card.querySelector('.product-name')?.textContent?.trim() || 'Produto Adidas';
        const category = card.dataset.type || card.querySelector('.product-category')?.textContent?.trim() || 'Adidas';
        const rawPrice = card.dataset.price || card.querySelector('.product-price')?.textContent || '0';
        const price = parsePreco(rawPrice);
        const desc = card.dataset.desc || `${name} da linha ${category}. Conforto, autenticidade e performance para o seu dia a dia ou treino.`;

        const imgEl = card.querySelector('img.product-img');
        const divImgEl = card.querySelector('div.product-img');

        if (modalMedia) {
            if (imgEl && imgEl.getAttribute('src')) {
                modalMedia.innerHTML = `<img src="${imgEl.getAttribute('src')}" alt="${name}">`;
            } else {
                modalMedia.innerHTML = `<span>${divImgEl ? divImgEl.textContent.trim() : name}</span>`;
            }
        }

        produtoSelecionado = { name, price };
        qtdModal = 1;

        if (modalTitle) modalTitle.textContent = name;
        if (modalCategory) modalCategory.textContent = category;
        if (modalPrice) modalPrice.textContent = formatBRL(price);
        if (modalDesc) modalDesc.textContent = desc;
        if (modalQtyEl) modalQtyEl.textContent = qtdModal;

        modal.classList.add('aberto');
        modal.setAttribute('aria-hidden', 'false');
    }

    function fecharModalCompra() {
        if (!modal) return;
        modal.classList.remove('aberto');
        modal.setAttribute('aria-hidden', 'true');
        produtoSelecionado = null;
    }

    document.querySelectorAll('.btn-comprar').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const card = btn.closest('.product-card');
            abrirModalCompra(card);
        });
    });

    document.getElementById('close-modal')?.addEventListener('click', fecharModalCompra);

    modal?.addEventListener('click', (e) => {
        if (e.target === modal) fecharModalCompra();
    });

    document.getElementById('modal-qty-minus')?.addEventListener('click', () => {
        if (qtdModal > 1) {
            qtdModal--;
            if (modalQtyEl) modalQtyEl.textContent = qtdModal;
        }
    });

    document.getElementById('modal-qty-plus')?.addEventListener('click', () => {
        qtdModal++;
        if (modalQtyEl) modalQtyEl.textContent = qtdModal;
    });

    function adicionarSelecionadoAoCarrinho() {
        if (!produtoSelecionado) return;
        const existing = cart.find(item => item.name === produtoSelecionado.name);
        if (existing) {
            existing.qty += qtdModal;
        } else {
            cart.push({ ...produtoSelecionado, qty: qtdModal });
        }
        saveAndRender();
    }

    document.getElementById('modal-add-only')?.addEventListener('click', () => {
        adicionarSelecionadoAoCarrinho();
        fecharModalCompra();
        if (cartPanel) cartPanel.style.display = 'block';
    });

    // 4. Menu / Modal de Forma de Pagamento
    const paymentModal = document.getElementById('payment-modal');
    const paymentSummary = document.getElementById('payment-summary');
    const paymentTotal = document.getElementById('payment-total');
    const cardFields = document.getElementById('card-fields');
    const paymentFeedback = document.getElementById('payment-feedback');
    const confirmPaymentBtn = document.getElementById('confirm-payment');

    function atualizarCamposCartao() {
        const metodo = document.querySelector('input[name="pagamento"]:checked')?.value;
        if (!cardFields) return;
        const ehCartao = metodo === 'Cartão de Crédito' || metodo === 'Cartão de Débito';
        cardFields.style.display = ehCartao ? 'flex' : 'none';
    }

    function abrirModalPagamento() {
        if (!paymentModal) return;

        const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
        const totalValor = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

        if (paymentSummary) {
            paymentSummary.textContent = `${totalQty} ${totalQty === 1 ? 'item' : 'itens'} no carrinho`;
        }
        if (paymentTotal) {
            paymentTotal.textContent = 'Total: ' + formatBRL(totalValor);
        }
        if (paymentFeedback) {
            paymentFeedback.style.display = 'none';
            paymentFeedback.textContent = '';
        }
        if (confirmPaymentBtn) {
            confirmPaymentBtn.disabled = false;
            confirmPaymentBtn.textContent = 'Confirmar Pagamento';
        }

        atualizarCamposCartao();
        paymentModal.classList.add('aberto');
        paymentModal.setAttribute('aria-hidden', 'false');
    }

    function fecharModalPagamento() {
        if (!paymentModal) return;
        paymentModal.classList.remove('aberto');
        paymentModal.setAttribute('aria-hidden', 'true');
    }

    document.getElementById('modal-confirm-buy')?.addEventListener('click', () => {
        adicionarSelecionadoAoCarrinho();
        fecharModalCompra();
        abrirModalPagamento();
    });

    document.querySelectorAll('input[name="pagamento"]').forEach(radio => {
        radio.addEventListener('change', atualizarCamposCartao);
    });

    document.getElementById('close-payment')?.addEventListener('click', fecharModalPagamento);

    paymentModal?.addEventListener('click', (e) => {
        if (e.target === paymentModal) fecharModalPagamento();
    });

    document.getElementById('back-to-store')?.addEventListener('click', fecharModalPagamento);

    confirmPaymentBtn?.addEventListener('click', () => {
        const metodo = document.querySelector('input[name="pagamento"]:checked')?.value || 'Pix';
        const totalValor = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

        if (metodo === 'Cartão de Crédito' || metodo === 'Cartão de Débito') {
            const num = document.getElementById('card-number')?.value.trim();
            const val = document.getElementById('card-expiry')?.value.trim();
            const cvv = document.getElementById('card-cvv')?.value.trim();
            if (!num || !val || !cvv) {
                if (paymentFeedback) {
                    paymentFeedback.style.display = 'block';
                    paymentFeedback.textContent = 'Preencha número, validade e CVV do cartão.';
                }
                return;
            }
        }

        cart = [];
        saveAndRender();

        if (paymentFeedback) {
            paymentFeedback.style.display = 'block';
            paymentFeedback.textContent = `Pedido confirmado via ${metodo} no valor de ${formatBRL(totalValor)}! Obrigado pela compra.`;
        }
        if (confirmPaymentBtn) {
            confirmPaymentBtn.disabled = true;
            confirmPaymentBtn.textContent = 'Pago ✓';
        }
    });

    // 5. Controles do painel do carrinho
    document.getElementById('cart-btn')?.addEventListener('click', (e) => {
        e.preventDefault();
        if (cartPanel) {
            cartPanel.style.display = 'block';
            updateCartUI();
        }
    });

    document.getElementById('close-cart')?.addEventListener('click', () => {
        if (cartPanel) cartPanel.style.display = 'none';
    });

    document.getElementById('clear-cart')?.addEventListener('click', () => {
        if (confirm('Deseja limpar o carrinho?')) {
            cart = [];
            saveAndRender();
        }
    });

    document.getElementById('go-checkout')?.addEventListener('click', () => {
        if (cart.length === 0) {
            alert('Seu carrinho está vazio.');
            return;
        }
        if (cartPanel) cartPanel.style.display = 'none';
        abrirModalPagamento();
    });

    // 6. Botão Explorar (desce a página)
    const botaoExplorar = document.getElementById('btnExplorar');
    if (botaoExplorar) {
        botaoExplorar.addEventListener('click', (event) => {
            event.preventDefault();
            window.scrollBy({
                top: 600,
                behavior: 'smooth'
            });
        });
    }

    // 7. Botão Voltar ao Topo
    const btnTopo = document.getElementById('btn-topo');
    if (btnTopo) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 300) {
                btnTopo.classList.add('visivel');
            } else {
                btnTopo.classList.remove('visivel');
            }
        });

        btnTopo.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }

    updateCartUI();
});