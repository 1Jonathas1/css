document.addEventListener('DOMContentLoaded', () => {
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
                        <small>R$ ${item.price.toFixed(2).replace('.', ',')} × ${item.qty}</small>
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
        cartTotal.textContent = 'Total: R$ ' + total.toFixed(2).replace('.', ',');
    }

    window.changeQty = (index, delta) => {
        if (!cart[index]) return;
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
        const price = parseFloat(String(rawPrice).replace(/[^\d,]/g, '').replace(',', '.'));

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
            setTimeout(() => {
                btn.textContent = 'Adicionar';
            }, 800);
        });
    });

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
        const price = parseFloat(String(rawPrice).replace(/[^\d,]/g, '').replace(',', '.')) || 0;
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
        if (modalPrice) modalPrice.textContent = 'R$ ' + price.toFixed(2).replace('.', ',');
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

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal?.classList.contains('aberto')) {
            fecharModalCompra();
        }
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

    updateCartUI();
});