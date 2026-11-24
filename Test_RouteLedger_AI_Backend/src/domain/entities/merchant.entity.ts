export interface MerchantProps {
  id: string;
  name: string;
  email: string;
  timezone?: string;
  active?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Merchant {
  public readonly id: string;
  public readonly name: string;
  public readonly email: string;
  public readonly timezone: string;
  public readonly active: boolean;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;

  constructor(props: MerchantProps) {
    this.id = props.id;
    this.name = props.name;
    this.email = props.email;
    this.timezone = props.timezone ?? 'America/Bogota';
    this.active = props.active ?? true;
    this.createdAt = props.createdAt ?? new Date();
    this.updatedAt = props.updatedAt ?? new Date();
  }
}
