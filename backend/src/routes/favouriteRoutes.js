import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { asyncHandler as h } from '../utils/http.js';
import { addFavourite, listFavouriteIds, listFavourites, removeFavourite } from '../controllers/favouriteController.js';

const router = express.Router();
router.use(protect);
router.get('/', h(listFavourites));
router.get('/ids', h(listFavouriteIds));
router.post('/add', h(addFavourite));
router.post('/remove', h(removeFavourite));

export default router;
