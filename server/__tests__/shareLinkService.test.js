import { describe, it, expect } from '@jest/globals';
import {
  evaluateLinkStatus,
  LINK_STATUS,
  toShareInfoDto,
} from '../src/services/shareLinkService.js';

describe('shareLinkService', () => {
  const baseLink = {
    isActive: true,
    expiresAt: null,
    maxDownloads: null,
    downloadCount: 0,
    password: null,
    file: { name: 'test.pdf', isDeleted: false },
  };

  it('returns ACTIVE for valid link', () => {
    const { status } = evaluateLinkStatus(baseLink);
    expect(status).toBe(LINK_STATUS.ACTIVE);
  });

  it('returns EXPIRED when expiresAt is in the past', () => {
    const { status } = evaluateLinkStatus({
      ...baseLink,
      expiresAt: new Date(Date.now() - 60_000),
    });
    expect(status).toBe(LINK_STATUS.EXPIRED);
  });

  it('returns ACTIVE when expiresAt is in the future', () => {
    const { status } = evaluateLinkStatus({
      ...baseLink,
      expiresAt: new Date(Date.now() + 3600_000),
    });
    expect(status).toBe(LINK_STATUS.ACTIVE);
  });

  it('returns REVOKED when isActive is false', () => {
    const { status } = evaluateLinkStatus({ ...baseLink, isActive: false });
    expect(status).toBe(LINK_STATUS.REVOKED);
  });

  it('returns LIMIT_REACHED when download cap hit', () => {
    const { status } = evaluateLinkStatus({
      ...baseLink,
      maxDownloads: 5,
      downloadCount: 5,
    });
    expect(status).toBe(LINK_STATUS.LIMIT_REACHED);
  });

  it('returns NOT_FOUND for null link', () => {
    const { status } = evaluateLinkStatus(null);
    expect(status).toBe(LINK_STATUS.NOT_FOUND);
  });

  it('toShareInfoDto sets canAccess false when expired', () => {
    const dto = toShareInfoDto(baseLink, LINK_STATUS.EXPIRED);
    expect(dto.expired).toBe(true);
    expect(dto.canAccess).toBe(false);
    expect(dto.fileName).toBe('test.pdf');
  });
});
