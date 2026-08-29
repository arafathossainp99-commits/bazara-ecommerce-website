// ============================================================================
// BAZARA E-COMMERCE - IMPROVED VERSION
// Features: Quantity tracking, debounced search, error handling, accessibility
// ============================================================================

// Demo products data
const demoProducts = [
  {
    id: 1,
    name: "Garden vegetable box",
    category: "grocery",
    price: 520,
    image: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: 2,
    name: "Sweet oranges, 1 kg",
    category: "grocery",
    price: 220,
    image: "https://images.unsplash.com/photo-1547514701-42782101795e?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: 3,
    name: "Easy linen dress",
    category: "fashion",
    price: 2490,
    image: "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: 4,
    name: "Everyday mini bag",
    category: "accessory",
    price: 1390,
    image: "https://images.unsplash.com/photo-1585488434455-7bbf0cd33c9e?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: 5,
    name: "Classic gold hoop earrings",
    category: "accessory",
    price: 890,
    image: "https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: 6,
    name: "Natural face care set",
    category: "beauty",
    price: 1250,
    image: "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=700&q=80"
  }
];

// ============================================================================
// STATE MANAGEMENT
// ============================================================================

let appState = {
  activeCategory: "all",
  searchTerm: "",
  toastTimer: null,
  searchDebounceTimer: null
};

// ============================================================================
// DOM ELEMENTS CACHE
// ============================================================================

const domElements = {
  productGrid: document.getElementById("productGrid"),
  productTotal: document.getElementById("productTotal"),
  cartCount: document.getElementById("cartCount"),
  cartItems: document.getElementById("cartItems"),
  cartTotal: document.getElementById("cartTotal"),
  cartDrawer: document.getElementById("cartDrawer"),
  adminPanel: document.getElementById("adminPanel"),
  adminProductList: document.getElementById("adminProductList"),
  toast: document.getElementById("toast"),
  searchInput: document.getElementById("searchInput"),
  openCart: document.getElementById("openCart"),
  closeCart: document.getElementById("closeCart"),
  openAdmin: document.getElementById("openAdmin"),
  closeAdmin: document.getElementById("closeAdmin"),
  productForm: document.getElementById("productForm"),
  resetProducts: document.getElementById("resetProducts"),
  checkoutButton: document.getElementById("checkoutButton"),
  categoryButtons: document.querySelectorAll(".category")
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Format currency with Bengali Taka symbol
 */
function money(value) {
  try {
    return `৳${Number(value).toLocaleString()}`;
  } catch (error) {
    console.error("Error formatting currency:", error);
    return `৳0`;
  }
}

/**
 * Show toast notification with auto-dismiss
 */
function showToast(message) {
  try {
    if (!message || typeof message !== "string") {
      console.warn("Invalid toast message:", message);
      return;
    }

    domElements.toast.textContent = message;
    domElements.toast.classList.add("show");

    clearTimeout(appState.toastTimer);
    appState.toastTimer = setTimeout(() => {
      domElements.toast.classList.remove("show");
    }, 2200);
  } catch (error) {
    console.error("Error showing toast:", error);
  }
}

// ============================================================================
// STORAGE FUNCTIONS WITH ERROR HANDLING
// ============================================================================

/**
 * Get products from localStorage with error handling
 */
function getProducts() {
  try {
    const saved = localStorage.getItem("bazaraProducts");
    return saved ? JSON.parse(saved) : [...demoProducts];
  } catch (error) {
    console.error("Error retrieving products:", error);
    showToast("Error loading products, using demo data");
    return [...demoProducts];
  }
}

/**
 * Save products to localStorage with error handling
 */
function saveProducts(products) {
  try {
    if (!Array.isArray(products)) {
      throw new Error("Products must be an array");
    }
    localStorage.setItem("bazaraProducts", JSON.stringify(products));
    return true;
  } catch (error) {
    console.error("Error saving products:", error);
    showToast("Error saving products");
    return false;
  }
}

/**
 * Get cart items from localStorage with error handling
 * Cart items are now objects with quantity tracking
 */
function getCart() {
  try {
    const saved = localStorage.getItem("bazaraCart");
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    console.error("Error retrieving cart:", error);
    showToast("Error loading cart");
    return [];
  }
}

/**
 * Save cart to localStorage with error handling
 */
function saveCart(cart) {
  try {
    if (!Array.isArray(cart)) {
      throw new Error("Cart must be an array");
    }
    localStorage.setItem("bazaraCart", JSON.stringify(cart));
    return true;
  } catch (error) {
    console.error("Error saving cart:", error);
    showToast("Error saving cart");
    return false;
  }
}

// ============================================================================
// PRODUCT MANAGEMENT
// ============================================================================

/**
 * Filter and render products based on category and search
 */
function renderProducts() {
  try {
    const products = getProducts().filter((product) => {
      const categoryMatches =
        appState.activeCategory === "all" || product.category === appState.activeCategory;

      const searchMatches = product.name
        .toLowerCase()
        .includes(appState.searchTerm.toLowerCase());

      return categoryMatches && searchMatches;
    });

    // Update product count
    domElements.productTotal.textContent = `${products.length} products`;

    // Handle empty state
    if (products.length === 0) {
      domElements.productGrid.innerHTML = "<p>No products found.</p>";
      return;
    }

    // Render products
    domElements.productGrid.innerHTML = products
      .map(
        (product) => `
          <article class="product-card">
            <img 
              src="${product.image}" 
              alt="${product.name}" 
              loading="lazy"
            />
            <small class="product-category">${product.category}</small>
            <h3>${product.name}</h3>
            <div class="product-bottom">
              <span>${money(product.price)}</span>
              <button 
                class="add-button" 
                onclick="addToCart(${product.id})"
                aria-label="Add ${product.name} to basket"
              >+</button>
            </div>
          </article>
        `
      )
      .join("");
  } catch (error) {
    console.error("Error rendering products:", error);
    showToast("Error loading products");
  }
}

// ============================================================================
// CART MANAGEMENT WITH QUANTITY TRACKING
// ============================================================================

/**
 * Add product to cart or increase quantity if already in cart
 */
function addToCart(productId) {
  try {
    const product = getProducts().find((item) => item.id === productId);

    if (!product) {
      console.warn("Product not found:", productId);
      return;
    }

    const cart = getCart();
    
    // Check if product already exists in cart
    const existingItem = cart.find(item => item.id === productId);

    if (existingItem) {
      // Increment quantity instead of adding duplicate
      existingItem.quantity = (existingItem.quantity || 1) + 1;
    } else {
      // Add new item with quantity
      cart.push({
        ...product,
        quantity: 1
      });
    }

    if (saveCart(cart)) {
      renderCart();
      showToast(`${product.name} added to basket`);
    }
  } catch (error) {
    console.error("Error adding to cart:", error);
    showToast("Error adding product to basket");
  }
}

/**
 * Remove item from cart by index
 */
function removeFromCart(index) {
  try {
    const cart = getCart();
    
    if (index < 0 || index >= cart.length) {
      console.warn("Invalid cart index:", index);
      return;
    }

    const removed = cart.splice(index, 1)[0];
    
    if (saveCart(cart)) {
      renderCart();
      showToast(`${removed.name} removed from basket`);
    }
  } catch (error) {
    console.error("Error removing from cart:", error);
    showToast("Error removing product from basket");
  }
}

/**
 * Decrease item quantity or remove if quantity becomes 0
 */
function decreaseQuantity(index) {
  try {
    const cart = getCart();
    
    if (index < 0 || index >= cart.length) {
      console.warn("Invalid cart index:", index);
      return;
    }

    if (cart[index].quantity && cart[index].quantity > 1) {
      cart[index].quantity--;
    } else {
      cart.splice(index, 1);
    }

    if (saveCart(cart)) {
      renderCart();
    }
  } catch (error) {
    console.error("Error decreasing quantity:", error);
    showToast("Error updating cart");
  }
}

/**
 * Increase item quantity
 */
function increaseQuantity(index) {
  try {
    const cart = getCart();
    
    if (index < 0 || index >= cart.length) {
      console.warn("Invalid cart index:", index);
      return;
    }

    cart[index].quantity = (cart[index].quantity || 1) + 1;

    if (saveCart(cart)) {
      renderCart();
    }
  } catch (error) {
    console.error("Error increasing quantity:", error);
    showToast("Error updating cart");
  }
}

/**
 * Render cart items with quantity controls
 */
function renderCart() {
  try {
    const cart = getCart();

    // Update cart count
    const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
    domElements.cartCount.textContent = totalItems;

    // Calculate and update total
    const total = cart.reduce((sum, item) => sum + (Number(item.price) * (item.quantity || 1)), 0);
    domElements.cartTotal.textContent = money(total);

    // Handle empty cart
    if (cart.length === 0) {
      domElements.cartItems.innerHTML = "<p>Your basket is empty.</p>";
      return;
    }

    // Render cart items
    domElements.cartItems.innerHTML = cart
      .map(
        (item, index) => `
          <div class="cart-row" role="listitem">
            <img src="${item.image}" alt="${item.name}" />
            <div>
              <strong>${item.name}</strong>
              <span>${money(item.price)}</span>
              <div class="quantity-controls">
                <button 
                  class="qty-button" 
                  onclick="decreaseQuantity(${index})"
                  aria-label="Decrease quantity"
                >−</button>
                <span class="qty-display">${item.quantity || 1}</span>
                <button 
                  class="qty-button" 
                  onclick="increaseQuantity(${index})"
                  aria-label="Increase quantity"
                >+</button>
              </div>
            </div>
            <button 
              class="remove-button" 
              onclick="removeFromCart(${index})"
              aria-label="Remove ${item.name} from basket"
            >
              REMOVE
            </button>
          </div>
        `
      )
      .join("");
  } catch (error) {
    console.error("Error rendering cart:", error);
    showToast("Error displaying cart");
  }
}

// ============================================================================
// ADMIN FUNCTIONS
// ============================================================================

/**
 * Render admin product list
 */
function renderAdminProducts() {
  try {
    const products = getProducts();

    if (products.length === 0) {
      domElements.adminProductList.innerHTML = "<p>No products available.</p>";
      return;
    }

    domElements.adminProductList.innerHTML = products
      .map(
        (product) => `
          <div class="admin-product" role="listitem">
            <img src="${product.image}" alt="${product.name}" />
            <div>
              <strong>${product.name}</strong>
              <small>${product.category} · ${money(product.price)}</small>
            </div>
            <button 
              class="delete-button" 
              onclick="deleteProduct(${product.id})"
              aria-label="Delete ${product.name}"
            >
              DELETE
            </button>
          </div>
        `
      )
      .join("");
  } catch (error) {
    console.error("Error rendering admin products:", error);
    showToast("Error loading products");
  }
}

/**
 * Delete product with error handling
 */
function deleteProduct(productId) {
  try {
    const products = getProducts().filter((product) => product.id !== productId);
    
    if (saveProducts(products)) {
      renderProducts();
      renderAdminProducts();
      showToast("Product deleted");
    }
  } catch (error) {
    console.error("Error deleting product:", error);
    showToast("Error deleting product");
  }
}

// ============================================================================
// DEBOUNCED SEARCH
// ============================================================================

/**
 * Debounced search to improve performance
 */
function handleSearch(event) {
  try {
    appState.searchTerm = event.target.value;
    
    clearTimeout(appState.searchDebounceTimer);
    appState.searchDebounceTimer = setTimeout(() => {
      renderProducts();
    }, 300);
  } catch (error) {
    console.error("Error handling search:", error);
  }
}

// ============================================================================
// CATEGORY FILTERING
// ============================================================================

/**
 * Handle category button clicks
 */
function handleCategoryClick(event) {
  try {
    const button = event.target;
    appState.activeCategory = button.dataset.category;

    // Update button states for accessibility
    domElements.categoryButtons.forEach((btn) => {
      if (btn === button) {
        btn.classList.add("active");
        btn.setAttribute("aria-pressed", "true");
      } else {
        btn.classList.remove("active");
        btn.setAttribute("aria-pressed", "false");
      }
    });

    renderProducts();
  } catch (error) {
    console.error("Error handling category click:", error);
  }
}

// ============================================================================
// UI CONTROLS
// ============================================================================

/**
 * Handle admin form submission
 */
function handleProductFormSubmit(event) {
  try {
    event.preventDefault();

    const formData = new FormData(event.target);
    const products = getProducts();

    const newProduct = {
      id: Date.now(),
      name: formData.get("name"),
      category: formData.get("category"),
      price: Number(formData.get("price")),
      image: formData.get("image")
    };

    // Validate inputs
    if (!newProduct.name || newProduct.price <= 0 || !newProduct.image) {
      showToast("Please fill in all fields correctly");
      return;
    }

    products.push(newProduct);
    
    if (saveProducts(products)) {
      event.target.reset();
      renderProducts();
      renderAdminProducts();
      showToast("New product added");
    }
  } catch (error) {
    console.error("Error submitting product form:", error);
    showToast("Error adding product");
  }
}

/**
 * Handle reset to demo products
 */
function handleResetProducts() {
  try {
    if (confirm("Are you sure you want to reset to demo products? This will remove all custom products.")) {
      localStorage.removeItem("bazaraProducts");
      renderProducts();
      renderAdminProducts();
      showToast("Demo products restored");
    }
  } catch (error) {
    console.error("Error resetting products:", error);
    showToast("Error resetting products");
  }
}

// ============================================================================
// EVENT LISTENERS
// ============================================================================

// Category filtering
domElements.categoryButtons.forEach((button) => {
  button.addEventListener("click", handleCategoryClick);
});

// Search with debouncing
domElements.searchInput.addEventListener("input", handleSearch);

// Cart drawer
domElements.openCart.addEventListener("click", () => {
  try {
    domElements.cartDrawer.classList.remove("hidden");
    domElements.closeCart.focus();
  } catch (error) {
    console.error("Error opening cart:", error);
  }
});

domElements.closeCart.addEventListener("click", () => {
  try {
    domElements.cartDrawer.classList.add("hidden");
  } catch (error) {
    console.error("Error closing cart:", error);
  }
});

// Admin panel
domElements.openAdmin.addEventListener("click", () => {
  try {
    domElements.adminPanel.classList.remove("hidden");
    renderAdminProducts();
    domElements.closeAdmin.focus();
  } catch (error) {
    console.error("Error opening admin panel:", error);
  }
});

domElements.closeAdmin.addEventListener("click", () => {
  try {
    domElements.adminPanel.classList.add("hidden");
  } catch (error) {
    console.error("Error closing admin panel:", error);
  }
});

// Product form submission
domElements.productForm.addEventListener("submit", handleProductFormSubmit);

// Reset products
domElements.resetProducts.addEventListener("click", handleResetProducts);

// Checkout button
domElements.checkoutButton.addEventListener("click", () => {
  try {
    const cart = getCart();
    if (cart.length === 0) {
      showToast("Your basket is empty");
      return;
    }
    showToast("Connect this button to Stripe, SSLCommerz or bKash payment API.");
  } catch (error) {
    console.error("Error during checkout:", error);
    showToast("Error processing checkout");
  }
});

// Close modals on Escape key
document.addEventListener("keydown", (event) => {
  try {
    if (event.key === "Escape") {
      if (!domElements.cartDrawer.classList.contains("hidden")) {
        domElements.cartDrawer.classList.add("hidden");
      }
      if (!domElements.adminPanel.classList.contains("hidden")) {
        domElements.adminPanel.classList.add("hidden");
      }
    }
  } catch (error) {
    console.error("Error handling keyboard event:", error);
  }
});

// ============================================================================
// INITIALIZATION
// ============================================================================

try {
  renderProducts();
  renderCart();
} catch (error) {
  console.error("Error during initialization:", error);
  showToast("Error initializing app");
}
