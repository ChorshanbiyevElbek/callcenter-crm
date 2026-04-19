import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, Request, HttpCode, Logger, Inject, forwardRef } from '@nestjs/common';
import { UsersService } from './users.service';
import { AsteriskService } from '../asterisk/asterisk.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from './user.entity';
import * as fs from 'fs';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  private readonly logger = new Logger(UsersController.name);

  constructor(
    private usersService: UsersService,
    @Inject(forwardRef(() => AsteriskService))
    private asteriskService: AsteriskService,
  ) {}

  // ============================================================
  // PJSIP.CONF AVTOMATIK BOSHQARISH
  // ============================================================
  private addSipExtension(ext: string, sipPassword: string, displayName: string): void {
    try {
      const confPath = process.env.PJSIP_CONF_PATH || '/etc/asterisk/pjsip.conf';
      if (!fs.existsSync(confPath)) {
        this.logger.warn(`pjsip.conf not found at ${confPath}`);
        return;
      }

      const content = fs.readFileSync(confPath, 'utf-8');
      if (content.includes(`[${ext}]`)) {
        this.logger.log(`Extension ${ext} already exists`);
        return;
      }

      const block = `
; === CRM Auto: ${displayName} (${ext}) ===
[${ext}]
type=endpoint
context=from-internal
disallow=all
allow=ulaw
allow=alaw
auth=${ext}
aors=${ext}
direct_media=no
force_rport=yes
rtp_symmetric=yes
rewrite_contact=yes
rtp_timeout=60
rtp_timeout_hold=300
rtp_keepalive=15
send_rpid=yes
send_pai=yes
callerid=${displayName} <${ext}>

[${ext}]
type=auth
auth_type=userpass
username=${ext}
password=${sipPassword}
nonce_lifetime=3600

[${ext}]
type=aor
max_contacts=1
remove_existing=yes
qualify_frequency=30
`;

      fs.appendFileSync(confPath, block);
      this.logger.log(`Added SIP extension ${ext}`);
      this.asteriskService.reloadPjsip().catch(() => {});
    } catch (error) {
      this.logger.error(`Failed to add SIP extension: ${error}`);
    }
  }

  private removeSipExtension(ext: string): void {
    try {
      const confPath = process.env.PJSIP_CONF_PATH || '/etc/asterisk/pjsip.conf';
      if (!fs.existsSync(confPath)) return;

      const content = fs.readFileSync(confPath, 'utf-8');
      const lines = content.split('\n');
      const newLines: string[] = [];
      let skip = false;
      let skipComment = false;

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        // Extension bilan bog'liq comment ni o'tkazish
        if (line.includes(`(${ext})`) && line.startsWith(';')) {
          skipComment = true;
          continue;
        }

        // [ext] section boshlanishi
        if (line === `[${ext}]`) {
          skip = true;
          skipComment = false;
          continue;
        }

        // Yangi section boshlanishi — skip to'xtatish
        if (skip && line.startsWith('[') && line !== `[${ext}]`) {
          skip = false;
        }

        if (!skip && !skipComment) {
          newLines.push(lines[i]);
        } else if (skip && line === '') {
          // Bo'sh qator — skip davom etadi (sectionlar orasida)
        }

        // Comment faqat bitta qator uchun
        if (skipComment && !line.startsWith(';')) {
          skipComment = false;
        }
      }

      const newContent = newLines.join('\n');
      if (newContent !== content) {
        fs.writeFileSync(confPath, newContent);
        this.logger.log(`Removed SIP extension ${ext} from pjsip.conf`);
        this.asteriskService.reloadPjsip().catch(() => {});
      } else {
        this.logger.warn(`Extension ${ext} not found in pjsip.conf`);
      }
    } catch (error) {
      this.logger.error(`Failed to remove SIP extension: ${error}`);
    }
  }

  // ============================================================
  // USER ENDPOINTS
  // ============================================================

  @Get('me')
  async getProfile(@Request() req: any) {
    return this.usersService.findById(req.user.sub);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPERVISOR)
  async getAllUsers(@Request() req: any) {
    const skip = req.query.skip ? parseInt(req.query.skip, 10) : 0;
    const take = req.query.take ? parseInt(req.query.take, 10) : 50;
    const { users, total } = await this.usersService.findAll(skip, take);
    return { data: users, total, skip, take };
  }

  @Get('active')
  async getActiveUsers() {
    return this.usersService.findActiveUsers();
  }

  @Get(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPERVISOR)
  async getUser(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(201)
  async createUser(
    @Body() body: {
      username: string;
      password: string;
      full_name: string;
      email: string;
      role?: UserRole;
      sip_extension: string;
      sip_password?: string;
    },
  ) {
    const user = await this.usersService.createUser(body);
    // SIP parol: maxsus berilsa shu, bo'lmasa CRM parolni ishlatamiz
    const sipPass = body.sip_password || body.password;
    this.addSipExtension(body.sip_extension, sipPass, body.full_name || body.username);
    return user;
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPERVISOR)
  @HttpCode(200)
  async updateUser(@Param('id') id: string, @Body() updateData: any) {
    return this.usersService.update(id, updateData);
  }

  @Patch(':id/toggle-active')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPERVISOR)
  @HttpCode(200)
  async toggleActive(@Param('id') id: string) {
    return this.usersService.toggleActive(id);
  }

  @Patch(':id/password')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(200)
  async changePassword(@Param('id') id: string, @Body() body: { password: string }) {
    const user = await this.usersService.findById(id);
    const result = await this.usersService.updatePasswordHashed(id, body.password);

    // SIP parolni ham yangilash (pjsip.conf da)
    if (user.sip_extension) {
      this.updateSipPassword(user.sip_extension, body.password);
    }

    return result;
  }

  private updateSipPassword(ext: string, newPassword: string): void {
    try {
      const confPath = process.env.PJSIP_CONF_PATH || '/etc/asterisk/pjsip.conf';
      if (!fs.existsSync(confPath)) return;

      let content = fs.readFileSync(confPath, 'utf-8');
      // [ext] type=auth blokidagi password ni o'zgartirish
      const regex = new RegExp(
        `(\\[${ext}\\]\\ntype=auth\\nauth_type=userpass\\nusername=${ext}\\npassword=)[^\\n]+`,
      );
      const newContent = content.replace(regex, `$1${newPassword}`);

      if (newContent !== content) {
        fs.writeFileSync(confPath, newContent);
        this.logger.log(`Updated SIP password for ${ext}`);
        this.asteriskService.reloadPjsip().catch(() => {});
      }
    } catch (error) {
      this.logger.error(`Failed to update SIP password: ${error}`);
    }
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(200)
  async deleteUser(@Param('id') id: string) {
    const user = await this.usersService.findById(id);
    if (user.sip_extension) {
      this.removeSipExtension(user.sip_extension);
    }
    await this.usersService.delete(id);
    return { success: true };
  }
}
