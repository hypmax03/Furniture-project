(() => {
    "use strict";

    const STORAGE_KEYS = {
        cart: "funiro_cart_v1",
        wishlist: "funiro_wishlist_v1",
        profile: "funiro_demo_profile_v1",
    };

    const PAGE_SIZE = 8;

    const PRODUCTS = [
        {
            id: "syltherine",
            name: "Syltherine",
            description: "Stylish cafe chair",
            category: "Dining",
            price: 2500000,
            image: "img/O-1.png",
            alt: "Syltherine stylish cafe chair and dining table set",
        },
        {
            id: "leviosa",
            name: "Leviosa",
            description: "Stylish cafe chair",
            category: "Dining",
            price: 2500000,
            image: "img/O-2.png",
            alt: "Leviosa white minimalist cafe chair",
        },
        {
            id: "lolito",
            name: "Lolito",
            description: "Luxury big sofa",
            category: "Living",
            price: 7000000,
            image: "img/O-3.png",
            alt: "Lolito luxury big living room sofa",
        },
        {
            id: "respira",
            name: "Respira",
            description: "Outdoor bar table and stool",
            category: "Dining",
            price: 500000,
            image: "img/O-4.png",
            alt: "Respira outdoor bar table and stool living arrangement",
        },
        {
            id: "grifo",
            name: "Grifo",
            description: "Night lamp",
            category: "Bedroom",
            price: 1500000,
            image: "img/Grifo.png",
            alt: "Grifo warm bedside night lamp",
        },
        {
            id: "muggo",
            name: "Muggo",
            description: "Small mug",
            category: "Dining",
            price: 150000,
            image: "img/muggo.png",
            alt: "Muggo ceramic accent mug and living room lounge",
        },
        {
            id: "pingky",
            name: "Pingky",
            description: "Cute bed set",
            category: "Bedroom",
            price: 7000000,
            image: "img/pingky.png",
            alt: "Pingky bright pink-accented sofa and bed set",
        },
        {
            id: "potty",
            name: "Potty",
            description: "Minimalist flower pot",
            category: "Living",
            price: 500000,
            image: "img/potty.png",
            alt: "Potty minimalist leather sofa and indoor flower pot setup",
        },
    ];

    const ROOM_DATA = [
        { number: "01 — Bed Room", title: "Inner Peace" },
        { number: "02 — Living Room", title: "Modern Living" },
        { number: "03 — Dining Room", title: "Luxury Dining" },
        { number: "04 — Office Room", title: "Minimal Workspace" },
    ];

    const POLICY_CONTENT = {
        payment: {
            title: "Payment Options",
            body: "Funiro supports demonstration of product browsing and cart totals in Indonesian Rupiah (Rp). No payment gateway is connected in this frontend demo, so no real charges or transactions occur.",
        },
        returns: {
            title: "Returns & Exchanges",
            body: "Standard furniture showcase policy information: unused items in original packaging are eligible for 14-day inspection in a production store. This is a static frontend demonstration.",
        },
        privacy: {
            title: "Privacy Policies",
            body: "Your shopping cart, wishlist, and optional demo profile name are stored locally in your browser via localStorage. No personal data is transmitted to any external server.",
        },
    };

    const state = {
        category: "All",
        searchQuery: "",
        visibleLimit: PAGE_SIZE,
        cart: loadStorage(STORAGE_KEYS.cart, []),
        wishlist: loadStorage(STORAGE_KEYS.wishlist, []),
        profile: loadStorage(STORAGE_KEYS.profile, { name: "Guest Shopper" }),
        slideIndex: 0,
    };

    const els = {};
    let toastTimer = null;
    let infoFadeTimer = null;

    function loadStorage(key, fallback) {
        try {
            const raw = window.localStorage.getItem(key);
            if (!raw) return fallback;
            const parsed = JSON.parse(raw);
            return parsed ?? fallback;
        } catch {
            return fallback;
        }
    }

    function saveStorage(key, value) {
        try {
            window.localStorage.setItem(key, JSON.stringify(value));
        } catch {
            // Ignore storage quota or privacy-mode errors
        }
    }

    function formatRupiah(amount) {
        return `Rp ${Number(amount).toLocaleString("id-ID")}`;
    }

    function getProductById(productId) {
        return PRODUCTS.find((p) => p.id === productId);
    }

    function getCartItem(productId) {
        return state.cart.find((item) => item.id === productId);
    }

    function isWishlisted(productId) {
        return state.wishlist.includes(productId);
    }

    function showToast(message) {
        if (!els.toast) return;
        els.toast.textContent = message;
        els.toast.hidden = false;
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => {
            els.toast.hidden = true;
        }, 2800);
    }

    function setupDialogFallbacks() {
        if ("closedBy" in HTMLDialogElement.prototype) return;
        document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
            let pressedOutside = false;
            const isOutside = (event) => {
                const rect = dialog.getBoundingClientRect();
                return (
                    event.clientX < rect.left ||
                    event.clientX > rect.right ||
                    event.clientY < rect.top ||
                    event.clientY > rect.bottom
                );
            };
            dialog.addEventListener("pointerdown", (event) => {
                pressedOutside = isOutside(event);
            });
            dialog.addEventListener("pointerup", (event) => {
                if (pressedOutside && isOutside(event)) {
                    dialog.close();
                }
            });
        });
    }

    function getFilteredProducts() {
        const query = state.searchQuery.trim().toLowerCase();
        return PRODUCTS.filter((product) => {
            const matchesCategory =
                state.category === "All" || product.category === state.category;
            const matchesQuery =
                !query ||
                product.name.toLowerCase().includes(query) ||
                product.description.toLowerCase().includes(query) ||
                product.category.toLowerCase().includes(query);
            return matchesCategory && matchesQuery;
        });
    }

    function syncCategoryControls() {
        els.filterPills.forEach((pill) => {
            const active = pill.dataset.filter === state.category;
            pill.classList.toggle("is-active", active);
            pill.setAttribute("aria-pressed", String(active));
        });

        els.rangeCards.forEach((card) => {
            const active = card.dataset.category === state.category;
            card.classList.toggle("is-selected", active);
            card.setAttribute("aria-pressed", String(active));
        });
    }

    function setCategoryFilter(category, shouldScroll = false) {
        state.category = category;
        state.visibleLimit = PAGE_SIZE;
        syncCategoryControls();
        renderProducts();

        if (shouldScroll) {
            const shopSection = document.getElementById("our-product");
            if (shopSection) {
                shopSection.scrollIntoView({ behavior: "smooth", block: "start" });
            }
        }
    }

    function renderProducts() {
        const filtered = getFilteredProducts();
        const visible = filtered.slice(0, state.visibleLimit);

        els.productsGrid.innerHTML = "";

        if (filtered.length === 0) {
            els.emptyProducts.hidden = false;
            els.showMoreBtn.hidden = true;
            els.resultsSummary.textContent = "Showing 0 products";
            return;
        }

        els.emptyProducts.hidden = true;
        const fragment = document.createDocumentFragment();

        visible.forEach((product) => {
            const cartEntry = getCartItem(product.id);
            const qtyInCart = cartEntry ? cartEntry.qty : 0;
            const wished = isWishlisted(product.id);

            const card = document.createElement("article");
            card.className = "product-card";
            card.dataset.productId = product.id;

            const overlayCartControls =
                qtyInCart > 0
                    ? `
                    <div class="overlay-qty-bar" role="group" aria-label="${product.name} cart quantity">
                        <button type="button" class="qty-btn" data-action="dec" data-id="${product.id}" aria-label="Decrease ${product.name} quantity">-</button>
                        <span class="qty-val">${qtyInCart}</span>
                        <button type="button" class="qty-btn" data-action="inc" data-id="${product.id}" aria-label="Increase ${product.name} quantity">+</button>
                        <button type="button" class="remove-inline-btn" data-action="remove-cart" data-id="${product.id}" aria-label="Remove ${product.name} from cart">
                            <i class="bi bi-trash3" aria-hidden="true"></i>
                        </button>
                    </div>`
                    : `<button type="button" class="overlay-cart-btn" data-action="add-cart" data-id="${product.id}">Add to cart</button>`;

            const mobileCartControls =
                qtyInCart > 0
                    ? `
                    <div class="qty-stepper" role="group" aria-label="${product.name} cart quantity">
                        <button type="button" class="qty-btn" data-action="dec" data-id="${product.id}" aria-label="Decrease ${product.name} quantity">-</button>
                        <span class="qty-val">${qtyInCart}</span>
                        <button type="button" class="qty-btn" data-action="inc" data-id="${product.id}" aria-label="Increase ${product.name} quantity">+</button>
                        <button type="button" class="remove-inline-btn" data-action="remove-cart" data-id="${product.id}" aria-label="Remove ${product.name} from cart">
                            <i class="bi bi-trash3" aria-hidden="true"></i>
                        </button>
                    </div>`
                    : `<button type="button" class="card-add-btn" data-action="add-cart" data-id="${product.id}">Add to cart</button>`;

            card.innerHTML = `
                <div class="product-media">
                    <img src="${product.image}" alt="${product.alt}" width="285" height="301">
                    <span class="product-category-tag">${product.category}</span>
                    <div class="product-overlay">
                        ${overlayCartControls}
                        <div class="overlay-actions">
                            <button type="button" class="overlay-link-btn" data-action="share" data-id="${product.id}">
                                <i class="bi bi-share" aria-hidden="true"></i>
                                <span>Share</span>
                            </button>
                            <button type="button" class="overlay-link-btn ${wished ? "is-wishlisted" : ""}" data-action="toggle-wish" data-id="${product.id}" aria-pressed="${wished}">
                                <i class="bi ${wished ? "bi-heart-fill" : "bi-heart"}" aria-hidden="true"></i>
                                <span>${wished ? "Liked" : "Like"}</span>
                            </button>
                        </div>
                    </div>
                </div>
                <div class="product-info">
                    <h3>${product.name}</h3>
                    <p class="product-desc">${product.description}</p>
                    <p class="product-price">${formatRupiah(product.price)}</p>
                    <div class="product-mobile-actions">
                        ${mobileCartControls}
                        <button type="button" class="card-icon-btn ${wished ? "is-wishlisted" : ""}" data-action="toggle-wish" data-id="${product.id}" aria-label="${wished ? "Remove from wishlist" : "Add to wishlist"}" aria-pressed="${wished}">
                            <i class="bi ${wished ? "bi-heart-fill" : "bi-heart"}" aria-hidden="true"></i>
                        </button>
                        <button type="button" class="card-icon-btn" data-action="share" data-id="${product.id}" aria-label="Share ${product.name}">
                            <i class="bi bi-share" aria-hidden="true"></i>
                        </button>
                    </div>
                </div>
            `;

            fragment.appendChild(card);
        });

        els.productsGrid.appendChild(fragment);

        const categoryLabel = state.category === "All" ? "" : ` in ${state.category}`;
        const queryLabel = state.searchQuery.trim()
            ? ` matching "${state.searchQuery.trim()}"`
            : "";
        els.resultsSummary.textContent = `Showing ${visible.length} of ${filtered.length} products${categoryLabel}${queryLabel}`;

        els.showMoreBtn.hidden = filtered.length <= state.visibleLimit;
    }

    function updateBadges() {
        const totalCartQty = state.cart.reduce((sum, item) => sum + item.qty, 0);
        els.cartCount.textContent = String(totalCartQty);
        els.cartCount.hidden = totalCartQty === 0;

        const wishCount = state.wishlist.length;
        els.wishlistCount.textContent = String(wishCount);
        els.wishlistCount.hidden = wishCount === 0;
    }

    function addToCart(productId) {
        const product = getProductById(productId);
        if (!product) return;

        const existing = getCartItem(productId);
        if (existing) {
            existing.qty += 1;
        } else {
            state.cart.push({ id: productId, qty: 1 });
        }

        saveStorage(STORAGE_KEYS.cart, state.cart);
        updateBadges();
        renderProducts();
        renderCart();
        showToast(`Added ${product.name} to cart.`);
    }

    function updateCartQty(productId, delta) {
        const existing = getCartItem(productId);
        if (!existing) return;

        existing.qty += delta;
        if (existing.qty <= 0) {
            removeFromCart(productId);
            return;
        }

        saveStorage(STORAGE_KEYS.cart, state.cart);
        updateBadges();
        renderProducts();
        renderCart();
    }

    function removeFromCart(productId) {
        const product = getProductById(productId);
        state.cart = state.cart.filter((item) => item.id !== productId);
        saveStorage(STORAGE_KEYS.cart, state.cart);
        updateBadges();
        renderProducts();
        renderCart();
        if (product) {
            showToast(`Removed ${product.name} from cart.`);
        }
    }

    function clearCart() {
        state.cart = [];
        saveStorage(STORAGE_KEYS.cart, state.cart);
        updateBadges();
        renderProducts();
        renderCart();
        showToast("Shopping cart cleared.");
    }

    function toggleWishlist(productId) {
        const product = getProductById(productId);
        if (!product) return;

        if (isWishlisted(productId)) {
            state.wishlist = state.wishlist.filter((id) => id !== productId);
            showToast(`Removed ${product.name} from wishlist.`);
        } else {
            state.wishlist.push(productId);
            showToast(`Saved ${product.name} to wishlist.`);
        }

        saveStorage(STORAGE_KEYS.wishlist, state.wishlist);
        updateBadges();
        renderProducts();
        renderWishlist();
    }

    function clearWishlist() {
        state.wishlist = [];
        saveStorage(STORAGE_KEYS.wishlist, state.wishlist);
        updateBadges();
        renderProducts();
        renderWishlist();
        showToast("Wishlist cleared.");
    }

    async function shareProduct(productId) {
        const product = getProductById(productId);
        if (!product) return;

        const shareText = `${product.name} (${product.description}) — ${formatRupiah(product.price)} on Funiro`;
        try {
            if (navigator.share) {
                await navigator.share({
                    title: `Funiro — ${product.name}`,
                    text: shareText,
                    url: window.location.href,
                });
                return;
            }
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(`${shareText} (${window.location.href})`);
                showToast(`Copied details for ${product.name}.`);
                return;
            }
        } catch {
            // Fall through to toast notice
        }
        showToast(`Share: ${shareText}`);
    }

    function renderCart() {
        const container = els.cartItemsContainer;
        container.innerHTML = "";

        // Drop stale ids if any
        const validItems = state.cart
            .map((entry) => {
                const product = getProductById(entry.id);
                return product ? { product, qty: entry.qty } : null;
            })
            .filter(Boolean);

        if (validItems.length === 0) {
            els.cartFooter.hidden = true;
            container.innerHTML = `
                <div class="drawer-empty">
                    <i class="bi bi-cart3" aria-hidden="true"></i>
                    <p>Your shopping cart is empty.</p>
                    <button type="button" class="btn-outline btn-sm" id="cart-browse-btn">Browse Products</button>
                </div>
            `;
            const browseBtn = document.getElementById("cart-browse-btn");
            if (browseBtn) {
                browseBtn.addEventListener("click", () => {
                    els.cartDialog.close();
                    document.getElementById("our-product")?.scrollIntoView({ behavior: "smooth" });
                });
            }
            return;
        }

        let totalQty = 0;
        let subtotal = 0;
        const fragment = document.createDocumentFragment();

        validItems.forEach(({ product, qty }) => {
            totalQty += qty;
            const itemSubtotal = product.price * qty;
            subtotal += itemSubtotal;

            const row = document.createElement("div");
            row.className = "drawer-item";
            row.innerHTML = `
                <img src="${product.image}" alt="${product.alt}" width="76" height="80">
                <div class="drawer-item-body">
                    <div class="drawer-item-top">
                        <div>
                            <h2 class="drawer-item-title">${product.name}</h2>
                            <p class="drawer-item-meta">${formatRupiah(product.price)} each</p>
                        </div>
                        <button type="button" class="remove-inline-btn" data-action="remove-cart" data-id="${product.id}" aria-label="Remove ${product.name} from cart">
                            <i class="bi bi-trash3" aria-hidden="true"></i>
                        </button>
                    </div>
                    <div class="drawer-item-controls">
                        <div class="qty-stepper" role="group" aria-label="Quantity for ${product.name}">
                            <button type="button" class="qty-btn" data-action="dec" data-id="${product.id}" aria-label="Decrease quantity of ${product.name}">-</button>
                            <span class="qty-val">${qty}</span>
                            <button type="button" class="qty-btn" data-action="inc" data-id="${product.id}" aria-label="Increase quantity of ${product.name}">+</button>
                        </div>
                        <span class="drawer-item-subtotal">${formatRupiah(itemSubtotal)}</span>
                    </div>
                </div>
            `;
            fragment.appendChild(row);
        });

        container.appendChild(fragment);
        els.cartTotalQty.textContent = String(totalQty);
        els.cartSubtotal.textContent = formatRupiah(subtotal);
        els.cartFooter.hidden = false;
    }

    function renderWishlist() {
        const container = els.wishlistItemsContainer;
        container.innerHTML = "";

        const wishedProducts = state.wishlist
            .map((id) => getProductById(id))
            .filter(Boolean);

        if (wishedProducts.length === 0) {
            els.wishlistFooter.hidden = true;
            container.innerHTML = `
                <div class="drawer-empty">
                    <i class="bi bi-heart" aria-hidden="true"></i>
                    <p>No saved items in your wishlist yet.</p>
                    <button type="button" class="btn-outline btn-sm" id="wishlist-browse-btn">Explore Furniture</button>
                </div>
            `;
            const browseBtn = document.getElementById("wishlist-browse-btn");
            if (browseBtn) {
                browseBtn.addEventListener("click", () => {
                    els.wishlistDialog.close();
                    document.getElementById("our-product")?.scrollIntoView({ behavior: "smooth" });
                });
            }
            return;
        }

        const fragment = document.createDocumentFragment();

        wishedProducts.forEach((product) => {
            const row = document.createElement("div");
            row.className = "drawer-item";
            row.innerHTML = `
                <img src="${product.image}" alt="${product.alt}" width="76" height="80">
                <div class="drawer-item-body">
                    <div class="drawer-item-top">
                        <div>
                            <h2 class="drawer-item-title">${product.name}</h2>
                            <p class="drawer-item-meta">${product.description} · ${formatRupiah(product.price)}</p>
                        </div>
                        <button type="button" class="remove-inline-btn" data-action="toggle-wish" data-id="${product.id}" aria-label="Remove ${product.name} from wishlist">
                            <i class="bi bi-x-lg" aria-hidden="true"></i>
                        </button>
                    </div>
                    <div class="drawer-item-controls">
                        <button type="button" class="btn-primary btn-sm" data-action="move-to-cart" data-id="${product.id}">Add to Cart</button>
                    </div>
                </div>
            `;
            fragment.appendChild(row);
        });

        container.appendChild(fragment);
        els.wishlistFooter.hidden = false;
    }

    function openInfoDialog(title, htmlContent) {
        els.infoDialogTitle.textContent = title;
        els.infoDialogBody.innerHTML = htmlContent;
        els.infoDialog.showModal();
    }

    function openAccountDialog() {
        const cartCount = state.cart.reduce((sum, i) => sum + i.qty, 0);
        const wishCount = state.wishlist.length;

        openInfoDialog(
            "Account (Frontend Demo)",
            `
            <span class="demo-badge">Frontend Demonstration Only</span>
            <p>Funiro runs without a backend server or real authentication. Your cart (${cartCount} items), wishlist (${wishCount} items), and display name are stored locally in this browser.</p>
            <form class="demo-profile-form" id="demo-profile-form">
                <label for="demo-profile-name">Local Display Name</label>
                <input type="text" id="demo-profile-name" name="displayName" value="${escapeHtml(state.profile.name || "Guest Shopper")}" maxlength="40" required>
                <div class="demo-profile-actions">
                    <button type="submit" class="btn-primary btn-sm">Save Local Name</button>
                    <button type="button" class="btn-outline btn-sm" id="reset-demo-data-btn">Reset Saved Data</button>
                </div>
            </form>
            `
        );

        const form = document.getElementById("demo-profile-form");
        const nameInput = document.getElementById("demo-profile-name");
        const resetBtn = document.getElementById("reset-demo-data-btn");

        if (form && nameInput) {
            form.addEventListener("submit", (event) => {
                event.preventDefault();
                const cleanName = nameInput.value.trim() || "Guest Shopper";
                state.profile = { name: cleanName };
                saveStorage(STORAGE_KEYS.profile, state.profile);
                els.infoDialog.close();
                showToast(`Updated local demo name to ${cleanName}.`);
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener("click", () => {
                state.cart = [];
                state.wishlist = [];
                state.profile = { name: "Guest Shopper" };
                saveStorage(STORAGE_KEYS.cart, state.cart);
                saveStorage(STORAGE_KEYS.wishlist, state.wishlist);
                saveStorage(STORAGE_KEYS.profile, state.profile);
                updateBadges();
                renderProducts();
                renderCart();
                renderWishlist();
                els.infoDialog.close();
                showToast("Cleared saved browser cart, wishlist, and profile.");
            });
        }
    }

    function openDemoCheckoutModal() {
        const totalQty = state.cart.reduce((sum, i) => sum + i.qty, 0);
        const subtotal = state.cart.reduce((sum, i) => {
            const p = getProductById(i.id);
            return sum + (p ? p.price * i.qty : 0);
        }, 0);

        els.cartDialog.close();
        openInfoDialog(
            "Order Summary (Frontend Demo)",
            `
            <span class="demo-badge">No Payment Processed</span>
            <p><strong>Customer:</strong> ${escapeHtml(state.profile.name || "Guest Shopper")}</p>
            <p><strong>Items:</strong> ${totalQty}</p>
            <p><strong>Estimated Subtotal:</strong> ${formatRupiah(subtotal)}</p>
            <p>This checkout preview is a frontend demonstration only. No real order was placed and no payment details were collected.</p>
            <div class="demo-profile-actions">
                <button type="button" class="btn-primary btn-sm" id="complete-demo-order-btn">Done</button>
            </div>
            `
        );

        const doneBtn = document.getElementById("complete-demo-order-btn");
        if (doneBtn) {
            doneBtn.addEventListener("click", () => {
                els.infoDialog.close();
            });
        }
    }

    function escapeHtml(text) {
        const div = document.createElement("div");
        div.textContent = text;
        return div.innerHTML;
    }

    function updateCarousel(animateInfo = true) {
        const track = els.slidesTrack;
        const viewport = els.carouselViewport;
        if (!track || !viewport) return;

        const slideElements = Array.from(track.children);
        if (slideElements.length === 0) return;

        const targetSlide = slideElements[state.slideIndex];
        const maxOffset = Math.max(0, track.scrollWidth - viewport.clientWidth);
        const rawOffset = targetSlide ? targetSlide.offsetLeft : 0;
        const clampedOffset = Math.min(rawOffset, maxOffset);

        track.style.transform = `translateX(-${clampedOffset}px)`;

        const room = ROOM_DATA[state.slideIndex];
        if (room) {
            els.slideNumber.textContent = room.number;
            els.slideTitle.textContent = room.title;
        }

        if (animateInfo) {
            els.slideInfo.classList.remove("active");
            window.clearTimeout(infoFadeTimer);
            infoFadeTimer = window.setTimeout(() => {
                els.slideInfo.classList.add("active");
            }, 40);
        }

        els.carouselDots.forEach((dot, idx) => {
            const active = idx === state.slideIndex;
            dot.classList.toggle("is-active", active);
            dot.setAttribute("aria-current", active ? "true" : "false");
        });
    }

    function stepCarousel(delta) {
        const total = ROOM_DATA.length;
        state.slideIndex = (state.slideIndex + delta + total) % total;
        updateCarousel(true);
    }

    function setupNewsletter() {
        const form = els.newsletterForm;
        const input = els.newsletterEmail;
        const feedback = els.newsletterFeedback;
        if (!form || !input || !feedback) return;

        let touched = false;

        function setFeedback(message, type) {
            feedback.textContent = message;
            feedback.classList.remove("is-error", "is-success");
            if (type) feedback.classList.add(type);
        }

        function validateEmail(showSuccess = false) {
            const value = input.value.trim();
            if (!value) {
                input.setAttribute("aria-invalid", "true");
                setFeedback("Please enter an email address.", "is-error");
                return false;
            }
            const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
            if (!emailValid) {
                input.setAttribute("aria-invalid", "true");
                setFeedback("Please enter a valid email address (for example, name@example.com).", "is-error");
                return false;
            }

            input.removeAttribute("aria-invalid");
            if (showSuccess) {
                setFeedback(
                    `Demo notice: "${value}" passed validation. No backend is connected, so no email was subscribed.`,
                    "is-success"
                );
            } else {
                setFeedback("", null);
            }
            return true;
        }

        input.addEventListener("blur", () => {
            if (input.value.trim().length > 0 || touched) {
                touched = true;
                validateEmail(false);
            }
        });

        input.addEventListener("input", () => {
            if (input.getAttribute("aria-invalid") === "true" || feedback.classList.contains("is-success")) {
                input.removeAttribute("aria-invalid");
                setFeedback("", null);
            }
        });

        form.addEventListener("submit", (event) => {
            event.preventDefault();
            touched = true;
            if (!validateEmail(true)) {
                input.focus();
                return;
            }
            input.value = "";
        });
    }

    function setupActiveNavTracking() {
        const links = Array.from(document.querySelectorAll(".primary-nav .nav-link"));
        const sections = links
            .map((link) => {
                const id = link.dataset.section;
                return { link, el: id ? document.getElementById(id) : null };
            })
            .filter((entry) => entry.el);

        if (!("IntersectionObserver" in window) || sections.length === 0) return;

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    links.forEach((l) => {
                        l.classList.toggle("is-active", l.dataset.section === entry.target.id);
                    });
                });
            },
            { rootMargin: "-35% 0px -55% 0px" }
        );

        sections.forEach(({ el }) => observer.observe(el));
    }

    function handleDelegatedProductAction(event) {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const { action, id } = button.dataset;
        if (!id) return;

        if (action === "add-cart") {
            addToCart(id);
        } else if (action === "inc") {
            updateCartQty(id, 1);
        } else if (action === "dec") {
            updateCartQty(id, -1);
        } else if (action === "remove-cart") {
            removeFromCart(id);
        } else if (action === "toggle-wish") {
            toggleWishlist(id);
        } else if (action === "share") {
            shareProduct(id);
        } else if (action === "move-to-cart") {
            addToCart(id);
        }
    }

    function cacheElements() {
        els.productsGrid = document.getElementById("products-grid");
        els.emptyProducts = document.getElementById("empty-products");
        els.resultsSummary = document.getElementById("results-summary");
        els.showMoreBtn = document.getElementById("show-more-btn");
        els.resetFiltersBtn = document.getElementById("reset-filters-btn");
        els.filterPills = Array.from(document.querySelectorAll(".filter-pill"));
        els.rangeCards = Array.from(document.querySelectorAll(".range-card"));
        els.searchForm = document.getElementById("product-search-form");
        els.searchInput = document.getElementById("product-search-input");
        els.clearSearchBtn = document.getElementById("clear-search-btn");
        els.focusSearchBtn = document.getElementById("focus-search-btn");

        els.cartDialog = document.getElementById("cart-dialog");
        els.openCartBtn = document.getElementById("open-cart-btn");
        els.closeCartBtn = document.getElementById("close-cart-btn");
        els.cartItemsContainer = document.getElementById("cart-items-container");
        els.cartFooter = document.getElementById("cart-footer");
        els.cartTotalQty = document.getElementById("cart-total-qty");
        els.cartSubtotal = document.getElementById("cart-subtotal");
        els.clearCartBtn = document.getElementById("clear-cart-btn");
        els.demoCheckoutBtn = document.getElementById("demo-checkout-btn");
        els.cartCount = document.getElementById("cart-count");

        els.wishlistDialog = document.getElementById("wishlist-dialog");
        els.openWishlistBtn = document.getElementById("open-wishlist-btn");
        els.closeWishlistBtn = document.getElementById("close-wishlist-btn");
        els.wishlistItemsContainer = document.getElementById("wishlist-items-container");
        els.wishlistFooter = document.getElementById("wishlist-footer");
        els.clearWishlistBtn = document.getElementById("clear-wishlist-btn");
        els.wishlistCount = document.getElementById("wishlist-count");

        els.infoDialog = document.getElementById("info-dialog");
        els.infoDialogTitle = document.getElementById("info-dialog-title");
        els.infoDialogBody = document.getElementById("info-dialog-body");
        els.closeInfoBtn = document.getElementById("close-info-btn");
        els.openAccountBtn = document.getElementById("open-account-btn");

        els.mobileNavDialog = document.getElementById("mobile-nav-dialog");
        els.openMobileNavBtn = document.getElementById("open-mobile-nav-btn");
        els.closeMobileNavBtn = document.getElementById("close-mobile-nav-btn");

        els.roomCarousel = document.getElementById("room-carousel");
        els.carouselViewport = document.getElementById("carousel-viewport");
        els.slidesTrack = document.getElementById("slides");
        els.slideInfo = document.getElementById("slide-info");
        els.slideNumber = document.getElementById("slide-number");
        els.slideTitle = document.getElementById("slide-title");
        els.carouselPrev = document.getElementById("carousel-prev");
        els.carouselNext = document.getElementById("carousel-next");
        els.carouselDots = Array.from(document.querySelectorAll(".carousel-dot"));

        els.newsletterForm = document.getElementById("newsletter-form");
        els.newsletterEmail = document.getElementById("newsletter-email");
        els.newsletterFeedback = document.getElementById("newsletter-feedback");
        els.toast = document.getElementById("toast-message");
    }

    function bindEvents() {
        els.rangeCards.forEach((card) => {
            card.addEventListener("click", () => {
                const selected = card.dataset.category;
                const nextCategory = state.category === selected ? "All" : selected;
                setCategoryFilter(nextCategory, true);
            });
        });

        els.filterPills.forEach((pill) => {
            pill.addEventListener("click", () => {
                setCategoryFilter(pill.dataset.filter, false);
            });
        });

        if (els.searchForm) {
            els.searchForm.addEventListener("submit", (event) => {
                event.preventDefault();
            });
        }

        if (els.searchInput) {
            els.searchInput.addEventListener("input", () => {
                state.searchQuery = els.searchInput.value;
                state.visibleLimit = PAGE_SIZE;
                els.clearSearchBtn.hidden = state.searchQuery.length === 0;
                renderProducts();
            });
        }

        if (els.clearSearchBtn) {
            els.clearSearchBtn.addEventListener("click", () => {
                els.searchInput.value = "";
                state.searchQuery = "";
                els.clearSearchBtn.hidden = true;
                renderProducts();
                els.searchInput.focus();
            });
        }

        if (els.focusSearchBtn) {
            els.focusSearchBtn.addEventListener("click", () => {
                document.getElementById("our-product")?.scrollIntoView({ behavior: "smooth", block: "start" });
                window.setTimeout(() => {
                    els.searchInput?.focus({ preventScroll: true });
                }, 300);
            });
        }

        if (els.resetFiltersBtn) {
            els.resetFiltersBtn.addEventListener("click", () => {
                state.category = "All";
                state.searchQuery = "";
                state.visibleLimit = PAGE_SIZE;
                if (els.searchInput) els.searchInput.value = "";
                if (els.clearSearchBtn) els.clearSearchBtn.hidden = true;
                syncCategoryControls();
                renderProducts();
            });
        }

        if (els.showMoreBtn) {
            els.showMoreBtn.addEventListener("click", () => {
                state.visibleLimit += PAGE_SIZE;
                renderProducts();
            });
        }

        els.productsGrid.addEventListener("click", handleDelegatedProductAction);
        els.cartItemsContainer.addEventListener("click", handleDelegatedProductAction);
        els.wishlistItemsContainer.addEventListener("click", handleDelegatedProductAction);

        els.openCartBtn.addEventListener("click", () => {
            renderCart();
            els.cartDialog.showModal();
        });
        els.closeCartBtn.addEventListener("click", () => els.cartDialog.close());
        els.clearCartBtn.addEventListener("click", clearCart);
        els.demoCheckoutBtn.addEventListener("click", openDemoCheckoutModal);

        els.openWishlistBtn.addEventListener("click", () => {
            renderWishlist();
            els.wishlistDialog.showModal();
        });
        els.closeWishlistBtn.addEventListener("click", () => els.wishlistDialog.close());
        els.clearWishlistBtn.addEventListener("click", clearWishlist);

        els.openAccountBtn.addEventListener("click", openAccountDialog);
        els.closeInfoBtn.addEventListener("click", () => els.infoDialog.close());

        els.openMobileNavBtn.addEventListener("click", () => {
            els.openMobileNavBtn.setAttribute("aria-expanded", "true");
            els.mobileNavDialog.showModal();
        });
        els.closeMobileNavBtn.addEventListener("click", () => els.mobileNavDialog.close());
        els.mobileNavDialog.addEventListener("close", () => {
            els.openMobileNavBtn.setAttribute("aria-expanded", "false");
        });
        els.mobileNavDialog.querySelectorAll(".mobile-nav-link").forEach((link) => {
            link.addEventListener("click", () => {
                els.mobileNavDialog.close();
            });
        });

        document.querySelectorAll(".footer-text-btn[data-policy]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const policy = POLICY_CONTENT[btn.dataset.policy];
                if (policy) {
                    openInfoDialog(
                        policy.title,
                        `<span class="demo-badge">Frontend Demo Info</span><p>${policy.body}</p>`
                    );
                }
            });
        });

        els.carouselPrev.addEventListener("click", () => stepCarousel(-1));
        els.carouselNext.addEventListener("click", () => stepCarousel(1));
        els.carouselDots.forEach((dot) => {
            dot.addEventListener("click", () => {
                const nextIndex = Number(dot.dataset.slide);
                if (!Number.isNaN(nextIndex)) {
                    state.slideIndex = nextIndex;
                    updateCarousel(true);
                }
            });
        });

        if (els.roomCarousel) {
            els.roomCarousel.addEventListener("keydown", (event) => {
                if (event.key === "ArrowLeft") {
                    event.preventDefault();
                    stepCarousel(-1);
                } else if (event.key === "ArrowRight") {
                    event.preventDefault();
                    stepCarousel(1);
                }
            });
        }

        if ("ResizeObserver" in window && els.carouselViewport) {
            const resizeObserver = new ResizeObserver(() => {
                updateCarousel(false);
            });
            resizeObserver.observe(els.carouselViewport);
        } else {
            window.addEventListener("resize", () => updateCarousel(false));
        }
    }

    function init() {
        cacheElements();
        setupDialogFallbacks();
        bindEvents();
        setupNewsletter();
        setupActiveNavTracking();
        syncCategoryControls();
        updateBadges();
        renderProducts();
        renderCart();
        renderWishlist();
        updateCarousel(false);
    }

    document.addEventListener("DOMContentLoaded", init);
})();
