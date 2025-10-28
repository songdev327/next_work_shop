// controllers/FoodTypeController.js
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

module.exports = {
  list: async (req, res) => {
    try {
      const shopId = Number(req.query.shopId)
      if (!shopId) return res.status(400).send({ error: 'shopId is required' })

      const results = await prisma.foodType.findMany({
        where: { status: 'use', shopId },
        orderBy: { id: 'desc' },
      })
      return res.send({ results })
    } catch (e) {
      return res.status(500).send({ error: e.message })
    }
  },

  create: async (req, res) => {
    try {
      const { name, remark = '', shopId } = req.body
      const sid = Number(shopId)
      if (!sid) return res.status(400).send({ error: 'shopId is required' })

      await prisma.foodType.create({
        data: { name, remark, shopId: sid, status: 'use' },
      })
      return res.send({ message: 'success' })
    } catch (e) {
      return res.status(500).send({ error: e.message })
    }
  },

  update: async (req, res) => {
    try {
      const { id, name, remark = '', shopId } = req.body
      await prisma.foodType.update({
        where: { id },
        data: { name, remark, shopId: Number(shopId) },
      })
      return res.send({ message: 'success' })
    } catch (e) {
      return res.status(500).send({ error: e.message })
    }
  },

  remove: async (req, res) => {
    try {
      const id = Number(req.params.id)
      await prisma.foodType.update({
        where: { id },
        data: { status: 'delete' },
      })
      return res.send({ message: 'success' })
    } catch (e) {
      return res.status(500).send({ error: e.message })
    }
  },
}