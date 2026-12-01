import Joi from 'joi';

const identifier = Joi.string().trim().pattern(/^.{1,191}$/su).required();
const submissionSchema = Joi.object({
  form_id: identifier,
  idempotency_key: identifier,
  email: Joi.string().max(254).email({ tlds: false, allowUnicode: false }).required(),
  data: Joi.object().unknown(true).required(),
}).unknown(true);

const listingSchema = Joi.object({
  formId: identifier.label('form_id'),
  page: Joi.string()
    .pattern(/^[1-9][0-9]*$/)
    .custom((value, helpers) => {
      const page = Number(value);
      return page <= 2_147_483_647 ? page : helpers.error('number.max', { limit: 2_147_483_647 });
    })
    .default(1),
});

export function validateSubmission(request, response, next) {
  const { error, value } = submissionSchema.validate(request.body ?? {});
  if (error) {
    return response.status(400).json({ error: error.details[0].message });
  }

  response.locals.submission = value;
  next();
}

export function validateListing(request, response, next) {
  const { error, value } = listingSchema.validate({
    formId: request.params.form_id,
    page: request.query.page,
  });
  if (error) {
    return response.status(400).json({ error: error.details[0].message });
  }

  response.locals.listing = value;
  next();
}
