import {
  FeatureFlagService,
  KYC_ENFORCEMENT_FLAG,
} from './feature-flag.service';

describe('FeatureFlagService', () => {
  const make = (flagRow: any, env: Record<string, string | undefined> = {}) => {
    const prisma = {
      featureFlag: { findUnique: jest.fn().mockResolvedValue(flagRow) },
    };
    const config = { get: jest.fn((k: string) => env[k]) };
    return {
      service: new FeatureFlagService(prisma as any, config as any),
      prisma,
    };
  };

  it('uses DB flag when present', async () => {
    const { service, prisma } = make(
      { key: KYC_ENFORCEMENT_FLAG, enabled: false },
      { STELLAR_NETWORK: 'public' },
    );
    await expect(service.isKycEnforcementEnabled()).resolves.toBe(false);
    expect(prisma.featureFlag.findUnique).toHaveBeenCalledWith({
      where: { key: KYC_ENFORCEMENT_FLAG },
    });
  });

  it('falls back to testnet default (disabled) when no DB row', async () => {
    const { service } = make(null, { STELLAR_NETWORK: 'testnet' });
    await expect(service.isKycEnforcementEnabled()).resolves.toBe(false);
  });

  it('falls back to non-testnet default (enabled) when no DB row', async () => {
    const { service } = make(null, { STELLAR_NETWORK: 'public' });
    await expect(service.isKycEnforcementEnabled()).resolves.toBe(true);
  });

  it('KYC_ENABLED env overrides network fallback when no DB row', async () => {
    const { service } = make(null, {
      STELLAR_NETWORK: 'public',
      KYC_ENABLED: 'false',
    });
    await expect(service.isKycEnforcementEnabled()).resolves.toBe(false);
  });
});
