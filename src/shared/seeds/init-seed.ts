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
    // Auth Admin (admin-prefixed endpoints only — user-facing /auth/* are public, not RBAC-controlled)
    {
      name: 'Register Admin',
      api_path: '/auth/admin/register',
      method: 'POST',
      module: 'Auth Admin',
      description: 'Register new admin account',
    },
    {
      name: 'Login Admin',
      api_path: '/auth/admin/login',
      method: 'POST',
      module: 'Auth Admin',
      description: 'Login admin account',
    },
    {
      name: 'Get Current Admin',
      api_path: '/auth/admin/me',
      method: 'GET',
      module: 'Auth Admin',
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
    // Admins
    {
      name: 'View Admins',
      api_path: '/admins',
      method: 'GET',
      module: 'Admins',
      description: 'List admins (with optional role filter and search)',
    },
    {
      name: 'View Admin Detail',
      api_path: '/admins/:id',
      method: 'GET',
      module: 'Admins',
      description: 'Get admin detail with role and permissions',
    },
    {
      name: 'Assign Role to Admin',
      api_path: '/admins/:id/role',
      method: 'PATCH',
      module: 'Admins',
      description: 'Assign or remove role of an admin',
    },
    // Reviews / Feedbacks (Admin)
    {
      name: 'View All Feedbacks',
      api_path: '/admin/reviews',
      method: 'GET',
      module: 'Reviews',
      description: 'List all customer feedbacks with filters',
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
    // Product Lines (admin-only endpoints; public GET /products is open)
    {
      name: 'Create Product Line',
      api_path: '/products/admin',
      method: 'POST',
      module: 'Product Lines',
      description: 'Create new product line (admin)',
    },
    {
      name: 'Update Product Line',
      api_path: '/products/admin/:id',
      method: 'PATCH',
      module: 'Product Lines',
      description: 'Update product line details (admin)',
    },
    {
      name: 'Delete Product Line',
      api_path: '/products/admin/:id',
      method: 'DELETE',
      module: 'Product Lines',
      description: 'Delete product line (admin, soft delete)',
    },
    // Product Variants (SKU-level admin operations)
    {
      name: 'Create Product Variant',
      api_path: '/admin/products/:productLineId/variants',
      method: 'POST',
      module: 'Products',
      description: 'Create new product variant for a product line',
    },
    {
      name: 'Get Product Variant',
      api_path: '/admin/products/variants/:id',
      method: 'GET',
      module: 'Products',
      description: 'Get product variant by ID',
    },
    {
      name: 'Update Product Variant',
      api_path: '/admin/products/variants/:id',
      method: 'PATCH',
      module: 'Products',
      description: 'Update product variant',
    },
    {
      name: 'Delete Product Variant',
      api_path: '/admin/products/variants/:id',
      method: 'DELETE',
      module: 'Products',
      description: 'Delete product variant (soft delete)',
    },
    // Categories (admin-only endpoints; public GET is open)
    {
      name: 'Create Category',
      api_path: '/categories',
      method: 'POST',
      module: 'Categories',
      description: 'Create new category (admin)',
    },
    {
      name: 'Update Category',
      api_path: '/categories/:id',
      method: 'PATCH',
      module: 'Categories',
      description: 'Update category details (admin)',
    },
    {
      name: 'Delete Category',
      api_path: '/categories/:id',
      method: 'DELETE',
      module: 'Categories',
      description: 'Delete category (admin, soft delete)',
    },
    // Product Images (admin-only)
    {
      name: 'Upload Product Image',
      api_path: '/product-images',
      method: 'POST',
      module: 'Product Images',
      description: 'Upload new product image (admin)',
    },
    {
      name: 'Update Product Image',
      api_path: '/product-images/:id',
      method: 'PATCH',
      module: 'Product Images',
      description: 'Update product image metadata (admin)',
    },
    {
      name: 'Delete Product Image',
      api_path: '/product-images/:id',
      method: 'DELETE',
      module: 'Product Images',
      description: 'Delete product image (admin)',
    },
    // Vouchers (Admin)
    {
      name: 'View Vouchers',
      api_path: '/admin/vouchers',
      method: 'GET',
      module: 'Vouchers',
      description: 'List all vouchers with filters and pagination',
    },
    {
      name: 'View Voucher Detail',
      api_path: '/admin/vouchers/:id',
      method: 'GET',
      module: 'Vouchers',
      description: 'Get voucher detail by ID',
    },
    {
      name: 'Create Voucher',
      api_path: '/admin/vouchers',
      method: 'POST',
      module: 'Vouchers',
      description: 'Create new voucher (admin)',
    },
    {
      name: 'Update Voucher',
      api_path: '/admin/vouchers/:id',
      method: 'PATCH',
      module: 'Vouchers',
      description: 'Update voucher details (admin)',
    },
    {
      name: 'Delete Voucher',
      api_path: '/admin/vouchers/:id',
      method: 'DELETE',
      module: 'Vouchers',
      description: 'Delete voucher (admin, soft delete)',
    },
    // Reviews (Admin)
    {
      name: 'Reply to Review',
      api_path: '/admin/reviews/:id/reply',
      method: 'POST',
      module: 'Reviews',
      description: 'Admin reply to a customer review',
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
    `✅ Created ${permissions.length} permissions (Auth Admin, Permissions, Roles, Orders, Product Lines, Products, Categories, Product Images, Vouchers, Reviews, Admins)`,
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
