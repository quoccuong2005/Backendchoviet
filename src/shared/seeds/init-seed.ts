import { DataSource } from 'typeorm';
import { hashPassword } from '@/shared/utils/hash.util';
import { Permission } from '@/features/permissions/entities/permission.entity';
import { Role } from '@/features/roles/entities/role.entity';
import { Admin } from '@/features/admins/entities/admin.entity';
import { User } from '@/features/users/entities/user.entity';

export async function initSeed(dataSource: DataSource) {
  console.log('🌱 Starting seed...');

  // 1. Create Permissions
  const permissions = await dataSource.getRepository(Permission).save([
    // Auth
    {
      name: 'Register User',
      api_path: '/auth/register',
      method: 'POST',
      module: 'Auth',
      description: 'Register new user account',
    },
    {
      name: 'Login User',
      api_path: '/auth/login',
      method: 'POST',
      module: 'Auth',
      description: 'Login user account',
    },
    {
      name: 'Get Current User',
      api_path: '/auth/me',
      method: 'GET',
      module: 'Auth',
      description: 'Get current authenticated user',
    },
    {
      name: 'Logout User',
      api_path: '/auth/logout',
      method: 'POST',
      module: 'Auth',
      description: 'Logout user account',
    },
    {
      name: 'Register Admin',
      api_path: '/auth/admin/register',
      method: 'POST',
      module: 'Auth',
      description: 'Register new admin account',
    },
    {
      name: 'Login Admin',
      api_path: '/auth/admin/login',
      method: 'POST',
      module: 'Auth',
      description: 'Login admin account',
    },
    {
      name: 'Get Current Admin',
      api_path: '/auth/admin/me',
      method: 'GET',
      module: 'Auth',
      description: 'Get current authenticated admin',
    },
    // Permissions
    {
      name: 'View Permissions',
      api_path: '/permissions',
      method: 'GET',
      module: 'Permissions',
      description: 'Get all permissions with pagination',
    },
    {
      name: 'Create Permission',
      api_path: '/permissions',
      method: 'POST',
      module: 'Permissions',
      description: 'Create new permission',
    },
    {
      name: 'Get Permission Details',
      api_path: '/permissions/:id',
      method: 'GET',
      module: 'Permissions',
      description: 'Get permission by ID',
    },
    {
      name: 'Update Permission',
      api_path: '/permissions/:id',
      method: 'PATCH',
      module: 'Permissions',
      description: 'Update permission details',
    },
    {
      name: 'Delete Permission',
      api_path: '/permissions/:id',
      method: 'DELETE',
      module: 'Permissions',
      description: 'Delete permission (soft delete)',
    },
    // Roles
    {
      name: 'View Roles',
      api_path: '/roles',
      method: 'GET',
      module: 'Roles',
      description: 'Get all roles with pagination',
    },
    {
      name: 'Create Role',
      api_path: '/roles',
      method: 'POST',
      module: 'Roles',
      description: 'Create new role',
    },
    {
      name: 'Get Role Details',
      api_path: '/roles/:id',
      method: 'GET',
      module: 'Roles',
      description: 'Get role by ID with permissions',
    },
    {
      name: 'Update Role',
      api_path: '/roles/:id',
      method: 'PATCH',
      module: 'Roles',
      description: 'Update role details',
    },
    {
      name: 'Delete Role',
      api_path: '/roles/:id',
      method: 'DELETE',
      module: 'Roles',
      description: 'Delete role (soft delete)',
    },
    {
      name: 'Assign Permissions to Role',
      api_path: '/roles/:id/permissions',
      method: 'PATCH',
      module: 'Roles',
      description: 'Assign or update permissions for role',
    },
    // Orders (Admin)
    {
      name: 'View Orders',
      api_path: '/admin/orders',
      method: 'GET',
      module: 'Orders',
      description: 'List all orders with filters and pagination',
    },
    {
      name: 'View Order Detail',
      api_path: '/admin/orders/:id',
      method: 'GET',
      module: 'Orders',
      description: 'Get order detail by ID with items',
    },
    {
      name: 'Update Order Status',
      api_path: '/admin/orders/:id/status',
      method: 'PATCH',
      module: 'Orders',
      description: 'Update order status by admin',
    },
    // Admins
    {
      name: 'View Admins',
      api_path: '/admins',
      method: 'GET',
      module: 'Admins',
      description: 'Get all admins with pagination',
    },
    {
      name: 'Create Admin',
      api_path: '/admins',
      method: 'POST',
      module: 'Admins',
      description: 'Create new admin account',
    },
    {
      name: 'Get Admin Details',
      api_path: '/admins/:id',
      method: 'GET',
      module: 'Admins',
      description: 'Get admin by ID with role',
    },
    {
      name: 'Update Admin',
      api_path: '/admins/:id',
      method: 'PATCH',
      module: 'Admins',
      description: 'Update admin details',
    },
    {
      name: 'Delete Admin',
      api_path: '/admins/:id',
      method: 'DELETE',
      module: 'Admins',
      description: 'Delete admin (soft delete)',
    },
  ]);

  console.log(
    `✅ Created ${permissions.length} permissions (Auth, Permissions, Roles, Admins modules)`,
  );

  // 2. Create Roles
  const adminRole = await dataSource.getRepository(Role).save({
    name: 'Admin',
    description: 'Administrator with full access',
    is_active: 1,
    permissions: permissions, // Admin has all permissions
  });

  const userRole = await dataSource.getRepository(Role).save({
    name: 'User',
    description: 'Regular user with basic permissions',
    is_active: 1,
    permissions: [], // Regular user has no admin permissions
  });

  console.log(`✅ Created ${2} roles`);

  // 3. Create SUPER_ADMIN (id=1)
  const hashedAdminPassword = await hashPassword('admin123456');
  const superAdmin = await dataSource.getRepository(Admin).save({
    name: 'Super Administrator',
    username: 'superadmin',
    email: 'superadmin@example.com',
    password: hashedAdminPassword,
    gender: 'Male',
    phone: '0901234567',
    role_id: adminRole.id,
    role: adminRole,
  });

  console.log(`✅ Created SUPER_ADMIN: ${superAdmin.username}`);

  // 4. Create sample Admin (non-super)
  const hashedAdminPassword2 = await hashPassword('admin123456');
  const sampleAdmin = await dataSource.getRepository(Admin).save({
    name: 'Admin User',
    username: 'admin',
    email: 'admin@example.com',
    password: hashedAdminPassword2,
    gender: 'Female',
    phone: '0912345678',
    role_id: adminRole.id,
    role: adminRole,
  });

  console.log(`✅ Created Admin: ${sampleAdmin.username}`);

  // 5. Create sample User
  const hashedUserPassword = await hashPassword('user123456');
  const sampleUser = await dataSource.getRepository(User).save({
    name: 'John Doe',
    username: 'johndoe',
    email: 'john@example.com',
    password: hashedUserPassword,
    gender: 'Male',
    phone: '0923456789',
  });

  console.log(`✅ Created User: ${sampleUser.username}`);

  console.log('\n🎉 Seed completed!');
  console.log('\n📝 Login credentials:');
  console.log('  Super Admin: superadmin / admin123456');
  console.log('  Admin: admin / admin123456');
  console.log('  User: johndoe / user123456');
}
