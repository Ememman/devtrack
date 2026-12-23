import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BackgroundJob, BackgroundJobSchema } from '../schemas/background-job.schema';
import { JobQueueService } from './job-queue.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: BackgroundJob.name, schema: BackgroundJobSchema }]),
  ],
  providers: [JobQueueService],
  exports: [JobQueueService],
})
export class JobsModule {}
