/**
 * Async handler wrapper to catch unhandled rejections and pass to next()
 * @param {(req: any, res: any, next: any) => Promise<any>} fn
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default asyncHandler;
