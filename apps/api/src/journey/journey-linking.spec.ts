import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import {
  JourneyService,
  normalizeProjectDomains,
  normalizeProjectRepositoryIds,
  normalizeProjectWorkspaceName,
} from './journey.service';

describe('JourneyService project linking normalization & persistence', () => {
  const userId = new Types.ObjectId().toString();

  it('normalizes project domains to bare lowercase hostnames and strips URL paths/queries', () => {
    expect(
      normalizeProjectDomains([
        'https://www.GitHub.com/user/repo?tab=readme',
        'http://docs.nestjs.com:443/overview#intro',
        'github.com',
        '  ',
        'bad host with spaces',
      ]),
    ).toEqual(['github.com', 'docs.nestjs.com']);
  });

  it('strips filesystem paths from workspaceName so only folder basename is stored', () => {
    expect(normalizeProjectWorkspaceName('C:\\Users\\Admin\\PROJ\\devtrack\\')).toBe('devtrack');
    expect(normalizeProjectWorkspaceName('/home/dev/work/api-service/')).toBe('api-service');
    expect(normalizeProjectWorkspaceName('   ')).toBeUndefined();
  });

  it('deduplicates and trims repositoryIds', () => {
    expect(normalizeProjectRepositoryIds([' repo1 ', 'repo2', 'repo1', ''])).toEqual([
      'repo1',
      'repo2',
    ]);
  });

  it('persists sanitized repositoryIds, workspaceName, and domains on createProject and updateProject', async () => {
    const projectId = new Types.ObjectId();
    const projectModel = {
      create: vi.fn(async (doc) => ({
        _id: projectId,
        ...doc,
        toObject: () => ({ _id: projectId, ...doc }),
      })),
      findOneAndUpdate: vi.fn(async (_filter, update) => ({
        _id: projectId,
        ...update.$set,
        toObject: () => ({ _id: projectId, ...update.$set }),
      })),
    };
    const noopModel = {};
    const service = new JourneyService(
      projectModel as never,
      noopModel as never,
      noopModel as never,
      noopModel as never,
      noopModel as never,
      noopModel as never,
      noopModel as never,
      noopModel as never,
      noopModel as never,
    );

    const created = await service.createProject(userId, {
      name: 'DevTrack',
      repositoryIds: ['r1', 'r1', 'r2'],
      workspaceName: 'C:\\Users\\Admin\\PROJ\\devtrack',
      domains: ['https://www.vercel.com/dashboard', 'localhost:3000/app'],
    });

    expect(projectModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        repositoryIds: ['r1', 'r2'],
        workspaceName: 'devtrack',
        domains: ['vercel.com', 'localhost'],
      }),
    );
    expect(created.domains).toEqual(['vercel.com', 'localhost']);

    const updated = await service.updateProject(userId, projectId.toString(), {
      workspaceName: '/workspace/devtrack-web',
      domains: ['https://render.com/docs'],
      repositoryIds: ['r2', 'r3'],
    });

    expect(projectModel.findOneAndUpdate).toHaveBeenCalledWith(
      expect.any(Object),
      {
        $set: expect.objectContaining({
          workspaceName: 'devtrack-web',
          domains: ['render.com'],
          repositoryIds: ['r2', 'r3'],
        }),
      },
      { new: true },
    );
    expect(updated.workspaceName).toBe('devtrack-web');
  });
});
