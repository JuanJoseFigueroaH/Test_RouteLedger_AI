export interface CourierProps {
  id: string;
  name: string;
  email: string;
  active?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Courier {
  public readonly id: string;
  public readonly name: string;
  public readonly email: string;
  public readonly active: boolean;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;

  constructor(props: CourierProps) {
    this.id = props.id;
    this.name = props.name;
    this.email = props.email;
    this.active = props.active ?? true;
    this.createdAt = props.createdAt ?? new Date();
    this.updatedAt = props.updatedAt ?? new Date();
  }
}
