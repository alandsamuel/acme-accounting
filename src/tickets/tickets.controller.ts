import {
  Body,
  ConflictException,
  Controller,
  Get,
  Post,
  BadRequestException,
} from '@nestjs/common';
import { Op } from 'sequelize';
import { Company } from '../../db/models/Company';
import {
  Ticket,
  TicketCategory,
  TicketStatus,
  TicketType,
} from '../../db/models/Ticket';
import { User, UserRole } from '../../db/models/User';

interface newTicketDto {
  type: TicketType;
  companyId: number;
}

interface TicketDto {
  id: number;
  type: TicketType;
  companyId: number;
  assigneeId: number;
  status: TicketStatus;
  category: TicketCategory;
}

@Controller('api/v1/tickets')
export class TicketsController {
  @Get()
  async findAll() {
    return await Ticket.findAll({ include: [Company, User] });
  }

  @Post()
  async create(@Body() newTicketDto: newTicketDto) {
    const { type, companyId } = newTicketDto;
    let category: TicketCategory;
    let userRole: UserRole[];

    const existingTicket = await Ticket.findOne({
      where: { companyId, type, status: { [Op.ne]: TicketStatus.resolved } },
    });

    if (existingTicket?.type === TicketType.registrationAddressChange) {
      throw new ConflictException(
        `A ticket of type ${type} for company ID ${companyId} already exists and is not resolved.`,
      );
    }

    switch (type) {
      case TicketType.managementReport:
        category = TicketCategory.accounting;
        userRole = [UserRole.accountant];
        break;
      case TicketType.registrationAddressChange:
        category = TicketCategory.corporate;
        userRole = [UserRole.corporateSecretary, UserRole.director];
        break;
      case TicketType.strikeOff:
        category = TicketCategory.management;
        userRole = [UserRole.director];
        break;
      default:
        throw new BadRequestException(`Invalid ticket type`);
    }

    const assignees = await User.findAll({
      where: { companyId, role: { [Op.in]: userRole } },
      order: [['createdAt', 'DESC']],
    });

    const accountant: User[] = [];
    const corporateSecretary: User[] = [];
    const director: User[] = [];
    let assignee: User;

    for (const assignee of assignees) {
      if (assignee.role === UserRole.accountant) {
        accountant.push(assignee);
      }
      if (assignee.role === UserRole.corporateSecretary) {
        corporateSecretary.push(assignee);
      }
      if (assignee.role === UserRole.director) {
        director.push(assignee);
      }
    }

    switch (type) {
      case TicketType.managementReport:
        if (accountant.length === 0)
          throw new ConflictException(
            `Cannot find user with role ${UserRole.accountant.toString()} to create a ticket`,
          );
        assignee = accountant[0];
        break;
      case TicketType.strikeOff:
        if (director.length === 0)
          throw new ConflictException(
            `Cannot find user with role ${UserRole.director.toString()} to create a ticket`,
          );
        if (director.length > 1)
          throw new ConflictException(
            `Multiple users with role ${UserRole.director.toString()}. Cannot create a ticket`,
          );
        assignee = director[0];

        await Ticket.update(
          { status: TicketStatus.resolved },
          { where: { companyId } },
        );

        break;
      default:
        if (corporateSecretary.length === 0) {
          // TODO : for registrationAddressChange ticket, if no corporateSecretary found, check the director role
          if (director.length === 0)
            throw new ConflictException(
              `Cannot find user with role ${UserRole.director.toString()} or ${UserRole.corporateSecretary.toString()} to create a ticket`,
            );
          if (director.length > 1)
            throw new ConflictException(
              `Multiple users with role ${UserRole.director.toString()}. Cannot create a ticket`,
            );
          assignee = director[0];
          break;
        }

        if (corporateSecretary.length > 1)
          throw new ConflictException(
            `Multiple users with role ${UserRole.corporateSecretary.toString()}. Cannot create a ticket`,
          );

        assignee = corporateSecretary[0];
        break;
    }

    const ticket = await Ticket.create({
      companyId,
      assigneeId: assignee.id,
      category,
      type,
      status: TicketStatus.open,
    });

    const ticketDto: TicketDto = {
      id: ticket.id,
      type: ticket.type,
      assigneeId: ticket.assigneeId,
      status: ticket.status,
      category: ticket.category,
      companyId: ticket.companyId,
    };

    return ticketDto;
  }
}
