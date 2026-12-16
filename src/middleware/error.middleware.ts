import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError.js";


export const globalErrorHandler = (err:Error,req: Request, res: Response,next: NextFunction)=>{
  const statusCode = err instanceof AppError? err.statusCode: 500;

  return res.status(statusCode).json({
    success: false,
    message: statusCode === 500
    ?"Internal server error"
    :err.message,
    data: null
  })
}