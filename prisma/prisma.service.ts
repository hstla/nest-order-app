// import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
// import { PrismaClient } from '../generated/prisma/client';
// import { Pool } from 'pg';

// @Injectable()
// export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
//   constructor() {
//     const pool = new Pool({
//       host: 'localhost',
//       port: 5432,
//       user: 'root',
//       password: 'secret',
//       database: 'nest_order',
//     });

//     const adapter = new PrismaPg(pool);

//     super({
//       adapter,
//     });
//   }

//   async onModuleInit() {
//     await this.$connect();
//   }

//   async onModuleDestroy() {
//     await this.$disconnect();
//   }
// }
// @Injectable()
// export class PrismaService extends PrismaClient {
//   constructor() {
//     const adapter = new PrismaPg({ url: process.env.DATABASE_URL });
//     super({ adapter });
//   }
// }

// @Injectable()
// export class PrismaService extends PrismaClient {
//   constructor() {
//     const adapter = new PrismaPg({ url: process.env.DATABASE_URL });
//     super({ adapter });
//   }
// }

import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    // pg.PoolConfig는 connectionString 사용
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });

    console.log("--------------------------------");
    console.log(process.env.DATABASE_URL);
    console.log("--------------------------------");


    const adapter = new PrismaPg(pool);

    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}