const { Router } = require('express')
const { body } = require('express-validator')
const { authenticate } = require('../middleware/auth')
const { anyAdmin, superAdminOnly } = require('../middleware/role')
const { validate } = require('../middleware/errorHandler')
const expenseController = require('../controllers/expenseController')
const router = Router()

router.use(authenticate, anyAdmin)

router.get('/pdf', expenseController.downloadPdf)
router.get('/', expenseController.list)
router.get('/:id', expenseController.getOne)
router.post('/', [
  body('type').trim().notEmpty().withMessage('Expense type is required'),
  body('date').notEmpty().withMessage('Date is required'),
  body('amount').notEmpty().withMessage('Amount is required'),
  validate,
], expenseController.create)
router.put('/:id', [
  body('type').optional().trim().notEmpty().withMessage('Expense type is required'),
  body('date').optional().notEmpty().withMessage('Date is required'),
  body('amount').optional().notEmpty().withMessage('Amount is required'),
  validate,
], expenseController.update)
router.delete('/:id', expenseController.remove)

module.exports = router
