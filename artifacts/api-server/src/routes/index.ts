import { Router, type IRouter } from "express";
import healthRouter from "./health";
import shopRouter from "./shop";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(healthRouter);
router.use(shopRouter);
router.use(storageRouter);

export default router;
