import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import * as shareLinkService from '../services/shareLinkService.js';
import { LINK_STATUS } from '../services/shareLinkService.js';

/**
 * Loads share link by :token and evaluates expiry/revocation/download limits.
 *
 * @param {'info' | 'access'} mode
 *   - info: allows expired/revoked/limit responses for UI (no file URL)
 *   - access: strict — only ACTIVE links proceed
 */
export const validateShareLink = (mode = 'access') =>
  asyncHandler(async (req, res, next) => {
    const { token } = req.params;

    if (!token || typeof token !== 'string' || token.length < 32) {
      throw ApiError.badRequest('Invalid share token');
    }

    const includePassword = mode === 'access';
    const link = await shareLinkService.findByToken(token, {
      includePassword,
      populateFile: true,
    });

    const { status } = shareLinkService.evaluateLinkStatus(link);

    if (status === LINK_STATUS.NOT_FOUND) {
      throw shareLinkService.errorForStatus(status);
    }

    if (link?.file?.isDeleted) {
      throw ApiError.gone('The shared file is no longer available');
    }

    req.shareLink = link;
    req.shareLinkStatus = status;

    if (mode === 'access') {
      shareLinkService.assertLinkAccessible(link);
    }

    next();
  });
