import { describe, expect, it } from 'vitest';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  it('returns API metadata', () => {
    const controller = new AppController(new AppService());
    const info = controller.getInfo();
    expect(info.name).toBe('DevTrack API');
    expect(info.version).toBe('0.1.0');
  });
});
