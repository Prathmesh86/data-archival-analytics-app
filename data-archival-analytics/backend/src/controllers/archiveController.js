import { archiveOldOrders, createDemoOldOrders } from '../services/archiveService.js';

export async function archiveOldOrdersController(req, res, next) {
  try {
    const data = await archiveOldOrders();
    const message = data.archivedCount > 0
      ? `${data.archivedCount} old orders archived successfully.`
      : 'No orders older than 30 days were found. Add demo old orders to test archival again.';

    res.status(200).json({
      success: true,
      message,
      data,
    });
  } catch (error) {
    next(error);
  }
}

export async function createDemoOldOrdersController(req, res, next) {
  try {
    const data = await createDemoOldOrders(req.body?.count || 25);
    res.status(201).json({
      success: true,
      message: `${data.insertedCount} demo old orders created successfully.`,
      data,
    });
  } catch (error) {
    next(error);
  }
}
