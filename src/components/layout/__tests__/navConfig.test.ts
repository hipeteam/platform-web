import { describe, expect, it } from 'vitest';
import { getNavItems, resolveRouteMeta } from '../navConfig';

describe('layout navConfig', () => {
  describe('getNavItems', () => {
    it('omits admin console for non-admin users and includes it for admins', () => {
      const guestItems = getNavItems('vi', false);
      expect(guestItems.map((i) => i.key)).toEqual(['daylight', 'games', 'hub']);

      const adminItems = getNavItems('en', true);
      expect(adminItems.map((i) => i.key)).toEqual(['daylight', 'games', 'hub', 'admin']);
      expect(adminItems[0].shortLabel).toBe('Dayflow');
      expect(adminItems[3].shortLabel).toBe('Admin');
    });
  });

  describe('resolveRouteMeta', () => {
    it('prioritizes route handle metadata and lets deeper matches override parent handles', () => {
      const meta = resolveRouteMeta(
        [
          { handle: { navKey: 'admin', chrome: 'focused' } },
          { handle: { chrome: 'default' } },
        ],
        '/admin/assets'
      );
      expect(meta).toEqual({
        navKey: 'admin',
        chrome: 'default',
        isDaylight: false,
      });
    });

    it('reads explicit isDaylight and immersive chrome from handle matches', () => {
      expect(
        resolveRouteMeta(
          [{ handle: { navKey: 'daylight', chrome: 'default', isDaylight: true } }],
          '/custom-daylight'
        )
      ).toEqual({
        navKey: 'daylight',
        chrome: 'default',
        isDaylight: true,
      });

      expect(
        resolveRouteMeta(
          [{ handle: { navKey: 'games', chrome: 'immersive' } }],
          '/bonkimals'
        )
      ).toEqual({
        navKey: 'games',
        chrome: 'immersive',
        isDaylight: false,
      });
    });

    it('falls back cleanly to pathname inference when matches are empty (e.g. MemoryRouter)', () => {
      expect(resolveRouteMeta([], '/')).toEqual({
        navKey: 'daylight',
        chrome: 'default',
        isDaylight: true,
      });
      expect(resolveRouteMeta([], '/daylight')).toEqual({
        navKey: 'daylight',
        chrome: 'default',
        isDaylight: true,
      });
      expect(resolveRouteMeta([], '/games')).toEqual({
        navKey: 'games',
        chrome: 'default',
        isDaylight: false,
      });
      expect(resolveRouteMeta([], '/bonkimals/rooms/BOT-PARTY')).toEqual({
        navKey: 'games',
        chrome: 'immersive',
        isDaylight: false,
      });
      expect(resolveRouteMeta([], '/arena')).toEqual({
        navKey: 'games',
        chrome: 'immersive',
        isDaylight: false,
      });
      expect(resolveRouteMeta([], '/tablesnap')).toEqual({
        navKey: 'hub',
        chrome: 'default',
        isDaylight: false,
      });
      expect(resolveRouteMeta([], '/backlog2redmine')).toEqual({
        navKey: 'hub',
        chrome: 'default',
        isDaylight: false,
      });
      expect(resolveRouteMeta([], '/admin/agentflow/runs')).toEqual({
        navKey: 'admin',
        chrome: 'focused',
        isDaylight: false,
      });
      expect(resolveRouteMeta([], '/admin/login')).toEqual({
        navKey: 'admin',
        chrome: 'default',
        isDaylight: false,
      });
    });
  });
});
