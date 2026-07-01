const { Router } = require('express')
const { authenticate } = require('../middleware/auth')
const { superAdminOnly } = require('../middleware/role')
const incomeController = require('../controllers/incomeController')

const router = Router()

router.use(authenticate, superAdminOnly)

router.get('/pdf', incomeController.downloadPdf)
router.get('/', incomeController.list)

module.exports = router
