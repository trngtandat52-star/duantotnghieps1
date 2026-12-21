const express = require('express');
const catalog = require('../controllers/storeCatalogController');
const auth = require('../controllers/storeAuthController');
const cart = require('../controllers/storeCartController');
const orders = require('../controllers/storeOrderController');
const { protectStoreUser, optionalStoreUser } = require('../middlewares/storeAuthMiddleware');

const router = express.Router();

router.post('/auth/register', auth.register);
router.post('/auth/login', auth.login);
router.post('/auth/verify-email', auth.verifyEmail);
router.post('/auth/resend-verification', auth.resendEmailVerification);
router.get('/auth/me', protectStoreUser, auth.getMe);
router.put('/auth/profile', protectStoreUser, auth.updateProfile);
router.post('/auth/change-password', protectStoreUser, auth.changePassword);
router.post('/auth/forgot-password', auth.forgotPassword);
router.post('/auth/reset-password', auth.resetPassword);

router.get('/products', catalog.getProducts);
router.get('/products/:slug', catalog.getProductDetail);
router.post('/products/:id/reviews', protectStoreUser, catalog.addReview);

router.get('/categories', catalog.getCategories);
router.get('/categories/:slug', catalog.getCategory);
router.get('/brands', catalog.getBrands);
router.get('/banners', catalog.getBanners);
router.get('/stores', catalog.getStores);
router.get('/posts', catalog.getPosts);
router.get('/posts/:slug', catalog.getPost);

router.get('/cart', protectStoreUser, cart.getCart);
router.post('/cart/items', protectStoreUser, cart.addCartItem);
router.put('/cart/items/:cartItemId', protectStoreUser, cart.updateCartItem);
router.delete('/cart/items/:cartItemId', protectStoreUser, cart.removeCartItem);
router.delete('/cart', protectStoreUser, cart.clearCart);

router.get('/wishlist', protectStoreUser, cart.getWishlist);
router.post('/wishlist', protectStoreUser, cart.addWishlist);
router.delete('/wishlist/:productId', protectStoreUser, cart.removeWishlist);

router.post('/coupons/apply', orders.applyCoupon);
router.post('/orders/stripe/checkout', optionalStoreUser, orders.stripeUnavailable);
router.get('/orders/stripe/session/:sessionId', orders.stripeUnavailable);
router.post('/orders', protectStoreUser, orders.createOrder);
router.get('/orders/my-orders', protectStoreUser, orders.getMyOrders);
router.put('/orders/:id/cancel', protectStoreUser, orders.cancelOrder);
router.get('/orders/:code', optionalStoreUser, orders.getOrderDetail);

module.exports = router;
