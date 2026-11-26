const offerService = require('../services/offer.service');

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const create = wrap(async (req, res) => {
  const offer = await offerService.createOffer(req.user.id, req.params.productId, req.body.amountCentavos);
  res.status(201).json({ success: true, data: offer, meta: {} });
});

const listMine = wrap(async (req, res) => {
  const offers = await offerService.listMyOffers(req.user.id);
  res.status(200).json({ success: true, data: offers, meta: {} });
});

const acceptCounter = wrap(async (req, res) => {
  const offer = await offerService.acceptCounter(req.user.id, req.params.offerId);
  res.status(200).json({ success: true, data: offer, meta: {} });
});

const adminList = wrap(async (req, res) => {
  const offers = await offerService.listOffers(req.validatedQuery.status);
  res.status(200).json({ success: true, data: offers, meta: {} });
});

const adminAccept = wrap(async (req, res) => {
  const offer = await offerService.adminAccept(req.params.offerId);
  res.status(200).json({ success: true, data: offer, meta: {} });
});

const adminReject = wrap(async (req, res) => {
  const offer = await offerService.adminReject(req.params.offerId);
  res.status(200).json({ success: true, data: offer, meta: {} });
});

const adminCounter = wrap(async (req, res) => {
  const offer = await offerService.adminCounter(req.params.offerId, req.body.counterAmountCentavos);
  res.status(200).json({ success: true, data: offer, meta: {} });
});

module.exports = { create, listMine, acceptCounter, adminList, adminAccept, adminReject, adminCounter };