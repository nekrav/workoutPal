import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

import { registerHbsHelpers } from '../admin/hbs-helpers';

// `hbs` is CommonJS (`module.exports = instance`); import via require so the
// instance methods (registerPartials/registerHelper) are preserved.
import hbs = require('hbs');

/**
 * Points Express at the Handlebars views — the admin panel and the
 * email-verification landing page — and registers partials and helpers.
 * Shared by the production bootstrap and the e2e harness so both render the
 * same templates the same way.
 */
export function configureViews(app: NestExpressApplication): void {
  const viewsDir = join(__dirname, '..', 'views');
  app.setBaseViewsDir(viewsDir);
  hbs.registerPartials(join(viewsDir, 'partials'));
  registerHbsHelpers(hbs);
  app.setViewEngine('hbs');
}
