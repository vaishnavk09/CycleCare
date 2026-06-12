/* eslint-disable @typescript-eslint/no-explicit-any */
import { 
  Organization, 
  User, 
  UserRole, 
  OrganizationType,
  WhiteLabelConfig,
  SubscriptionPlan,
  APIResponse 
} from '../../types';

export class OrganizationService {
  constructor() {
    // Initialize organization service
  }

  async createOrganization(
    organizationData: {
      name: string;
      type: OrganizationType;
      adminEmail: string;
      adminName: string;
      subscriptionPlanId: string;
      settings?: any;
    }
  ): Promise<APIResponse<Organization>> {
    try {
      // Validate organization data
      const validation = this.validateOrganizationData(organizationData);
      if (!validation.isValid) {
        return {
          success: false,
          error: { code: 'INVALID_DATA', message: validation.error || 'Invalid organization data' }
        };
      }

      // Check if organization name is available
      const isNameAvailable = await this.isOrganizationNameAvailable(organizationData.name);
      if (!isNameAvailable) {
        return {
          success: false,
          error: { code: 'NAME_TAKEN', message: 'Organization name is already taken' }
        };
      }

      // Get subscription plan
      const subscriptionPlan = await this.getSubscriptionPlan(organizationData.subscriptionPlanId);
      if (!subscriptionPlan) {
        return {
          success: false,
          error: { code: 'INVALID_PLAN', message: 'Invalid subscription plan' }
        };
      }

      // Create organization
      const organization: Organization = {
        id: this.generateId(),
        name: organizationData.name,
        type: organizationData.type,
        settings: this.getDefaultOrganizationSettings(organizationData.type),
        whiteLabel: this.getDefaultWhiteLabelConfig(),
        subscription: subscriptionPlan,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Save organization to database
      const savedOrganization = await this.saveOrganization(organization);

      // Create admin user
      await this.createOrganizationAdmin(
        savedOrganization.id,
        organizationData.adminEmail,
        organizationData.adminName
      );

      return {
        success: true,
        data: savedOrganization
      };
    } catch (error) {
      console.error('Create organization error:', error);
      return {
        success: false,
        error: { code: 'CREATE_FAILED', message: 'Failed to create organization' }
      };
    }
  }

  async updateOrganization(
    organizationId: string,
    updates: Partial<Organization>,
    requestingUserId: string
  ): Promise<APIResponse<Organization>> {
    try {
      // Verify user has permission to update organization
      const hasPermission = await this.hasOrganizationPermission(
        requestingUserId,
        organizationId,
        'update_organization'
      );
      
      if (!hasPermission) {
        return {
          success: false,
          error: { code: 'INSUFFICIENT_PERMISSIONS', message: 'Insufficient permissions' }
        };
      }

      // Get current organization
      const currentOrganization = await this.getOrganizationById(organizationId);
      if (!currentOrganization) {
        return {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Organization not found' }
        };
      }

      // Validate updates
      const validation = this.validateOrganizationUpdates(updates);
      if (!validation.isValid) {
        return {
          success: false,
          error: { code: 'INVALID_UPDATES', message: validation.error || 'Invalid updates' }
        };
      }

      // Apply updates
      const updatedOrganization: Organization = {
        ...currentOrganization,
        ...updates,
        updatedAt: new Date().toISOString()
      };

      // Save updates
      const savedOrganization = await this.saveOrganization(updatedOrganization);

      return {
        success: true,
        data: savedOrganization
      };
    } catch (error) {
      console.error('Update organization error:', error);
      return {
        success: false,
        error: { code: 'UPDATE_FAILED', message: 'Failed to update organization' }
      };
    }
  }

  async getOrganizationUsers(
    organizationId: string,
    requestingUserId: string,
    filters?: {
      role?: UserRole;
      status?: 'active' | 'inactive' | 'all';
      search?: string;
      page?: number;
      limit?: number;
    }
  ): Promise<APIResponse<{ users: User[]; total: number; page: number; limit: number }>> {
    try {
      // Verify user has permission to view organization users
      const hasPermission = await this.hasOrganizationPermission(
        requestingUserId,
        organizationId,
        'view_users'
      );
      
      if (!hasPermission) {
        return {
          success: false,
          error: { code: 'INSUFFICIENT_PERMISSIONS', message: 'Insufficient permissions' }
        };
      }

      // Get users with filters
      const result = await this.getUsersByOrganization(organizationId, filters);

      return {
        success: true,
        data: result
      };
    } catch (error) {
      console.error('Get organization users error:', error);
      return {
        success: false,
        error: { code: 'FETCH_FAILED', message: 'Failed to fetch organization users' }
      };
    }
  }

  async inviteUser(
    organizationId: string,
    inviteData: {
      email: string;
      role: UserRole;
      message?: string;
    },
    requestingUserId: string
  ): Promise<APIResponse<{ inviteId: string }>> {
    try {
      // Verify user has permission to invite users
      const hasPermission = await this.hasOrganizationPermission(
        requestingUserId,
        organizationId,
        'invite_users'
      );
      
      if (!hasPermission) {
        return {
          success: false,
          error: { code: 'INSUFFICIENT_PERMISSIONS', message: 'Insufficient permissions' }
        };
      }

      // Check if user is already in organization
      const existingUser = await this.findUserByEmailInOrganization(
        inviteData.email,
        organizationId
      );
      
      if (existingUser) {
        return {
          success: false,
          error: { code: 'USER_EXISTS', message: 'User is already a member of this organization' }
        };
      }

      // Check subscription limits
      const organization = await this.getOrganizationById(organizationId);
      if (!organization) {
        return {
          success: false,
          error: { code: 'ORGANIZATION_NOT_FOUND', message: 'Organization not found' }
        };
      }

      const currentUserCount = await this.getOrganizationUserCount(organizationId);
      if (currentUserCount >= organization.subscription.userLimit) {
        return {
          success: false,
          error: { code: 'USER_LIMIT_EXCEEDED', message: 'Organization user limit exceeded' }
        };
      }

      // Create invite
      const invite = await this.createUserInvite(
        organizationId,
        inviteData.email,
        inviteData.role,
        requestingUserId,
        inviteData.message
      );

      // Send invite email
      await this.sendInviteEmail(invite);

      return {
        success: true,
        data: { inviteId: invite.id }
      };
    } catch (error) {
      console.error('Invite user error:', error);
      return {
        success: false,
        error: { code: 'INVITE_FAILED', message: 'Failed to invite user' }
      };
    }
  }

  async removeUser(
    organizationId: string,
    userIdToRemove: string,
    requestingUserId: string
  ): Promise<APIResponse<boolean>> {
    try {
      // Verify user has permission to remove users
      const hasPermission = await this.hasOrganizationPermission(
        requestingUserId,
        organizationId,
        'remove_users'
      );
      
      if (!hasPermission) {
        return {
          success: false,
          error: { code: 'INSUFFICIENT_PERMISSIONS', message: 'Insufficient permissions' }
        };
      }

      // Prevent self-removal of organization admin
      if (requestingUserId === userIdToRemove) {
        const requestingUser = await this.getUserById(requestingUserId);
        if (requestingUser?.role === 'organization_admin') {
          return {
            success: false,
            error: { code: 'CANNOT_REMOVE_SELF', message: 'Organization admin cannot remove themselves' }
          };
        }
      }

      // Remove user from organization
      await this.removeUserFromOrganization(userIdToRemove, organizationId);

      return {
        success: true,
        data: true
      };
    } catch (error) {
      console.error('Remove user error:', error);
      return {
        success: false,
        error: { code: 'REMOVAL_FAILED', message: 'Failed to remove user' }
      };
    }
  }

  async updateUserRole(
    organizationId: string,
    userIdToUpdate: string,
    newRole: UserRole,
    requestingUserId: string
  ): Promise<APIResponse<User>> {
    try {
      // Verify user has permission to update user roles
      const hasPermission = await this.hasOrganizationPermission(
        requestingUserId,
        organizationId,
        'update_user_roles'
      );
      
      if (!hasPermission) {
        return {
          success: false,
          error: { code: 'INSUFFICIENT_PERMISSIONS', message: 'Insufficient permissions' }
        };
      }

      // Validate role change
      const roleValidation = await this.validateRoleChange(
        organizationId,
        userIdToUpdate,
        newRole,
        requestingUserId
      );
      
      if (!roleValidation.isValid) {
        return {
          success: false,
          error: { code: 'INVALID_ROLE_CHANGE', message: roleValidation.error || 'Invalid role change' }
        };
      }

      // Update user role
      const updatedUser = await this.updateUserRoleInOrganization(
        userIdToUpdate,
        organizationId,
        newRole
      );

      return {
        success: true,
        data: updatedUser
      };
    } catch (error) {
      console.error('Update user role error:', error);
      return {
        success: false,
        error: { code: 'UPDATE_ROLE_FAILED', message: 'Failed to update user role' }
      };
    }
  }

  async updateWhiteLabelConfig(
    organizationId: string,
    whiteLabelConfig: Partial<WhiteLabelConfig>,
    requestingUserId: string
  ): Promise<APIResponse<WhiteLabelConfig>> {
    try {
      // Verify user has permission to update white label config
      const hasPermission = await this.hasOrganizationPermission(
        requestingUserId,
        organizationId,
        'update_white_label'
      );
      
      if (!hasPermission) {
        return {
          success: false,
          error: { code: 'INSUFFICIENT_PERMISSIONS', message: 'Insufficient permissions' }
        };
      }

      // Get current organization
      const organization = await this.getOrganizationById(organizationId);
      if (!organization) {
        return {
          success: false,
          error: { code: 'ORGANIZATION_NOT_FOUND', message: 'Organization not found' }
        };
      }

      // Validate white label config
      const validation = this.validateWhiteLabelConfig(whiteLabelConfig);
      if (!validation.isValid) {
        return {
          success: false,
          error: { code: 'INVALID_CONFIG', message: validation.error || 'Invalid white label configuration' }
        };
      }

      // Update white label config
      const updatedConfig: WhiteLabelConfig = {
        ...organization.whiteLabel,
        ...whiteLabelConfig
      };

      // Save updated organization
      await this.updateOrganization(organizationId, { whiteLabel: updatedConfig }, requestingUserId);

      return {
        success: true,
        data: updatedConfig
      };
    } catch (error) {
      console.error('Update white label config error:', error);
      return {
        success: false,
        error: { code: 'UPDATE_FAILED', message: 'Failed to update white label configuration' }
      };
    }
  }

  async getOrganizationAnalytics(
    organizationId: string,
    requestingUserId: string,
    timeframe: 'week' | 'month' | 'quarter' | 'year' = 'month'
  ): Promise<APIResponse<any>> {
    try {
      // Verify user has permission to view analytics
      const hasPermission = await this.hasOrganizationPermission(
        requestingUserId,
        organizationId,
        'view_analytics'
      );
      
      if (!hasPermission) {
        return {
          success: false,
          error: { code: 'INSUFFICIENT_PERMISSIONS', message: 'Insufficient permissions' }
        };
      }

      // Get analytics data
      const analytics = await this.generateOrganizationAnalytics(organizationId, timeframe);

      return {
        success: true,
        data: analytics
      };
    } catch (error) {
      console.error('Get organization analytics error:', error);
      return {
        success: false,
        error: { code: 'ANALYTICS_FAILED', message: 'Failed to fetch organization analytics' }
      };
    }
  }

  // Private helper methods
  private validateOrganizationData(data: any): { isValid: boolean; error?: string } {
    if (!data.name || data.name.trim().length < 2) {
      return { isValid: false, error: 'Organization name must be at least 2 characters long' };
    }

    if (!data.type || !['healthcare_clinic', 'research_institution', 'enterprise', 'educational'].includes(data.type)) {
      return { isValid: false, error: 'Invalid organization type' };
    }

    if (!data.adminEmail || !this.isValidEmail(data.adminEmail)) {
      return { isValid: false, error: 'Valid admin email is required' };
    }

    if (!data.adminName || data.adminName.trim().length < 2) {
      return { isValid: false, error: 'Admin name must be at least 2 characters long' };
    }

    return { isValid: true };
  }

  private validateOrganizationUpdates(updates: Partial<Organization>): { isValid: boolean; error?: string } {
    if (updates.name && updates.name.trim().length < 2) {
      return { isValid: false, error: 'Organization name must be at least 2 characters long' };
    }

    return { isValid: true };
  }

  private validateWhiteLabelConfig(config: Partial<WhiteLabelConfig>): { isValid: boolean; error?: string } {
    if (config.primaryColor && !this.isValidColor(config.primaryColor)) {
      return { isValid: false, error: 'Invalid primary color format' };
    }

    if (config.secondaryColor && !this.isValidColor(config.secondaryColor)) {
      return { isValid: false, error: 'Invalid secondary color format' };
    }

    if (config.customDomain && !this.isValidDomain(config.customDomain)) {
      return { isValid: false, error: 'Invalid custom domain format' };
    }

    return { isValid: true };
  }

  private async validateRoleChange(
    organizationId: string,
    userIdToUpdate: string,
    newRole: UserRole,
    requestingUserId: string
  ): Promise<{ isValid: boolean; error?: string }> {
    // Get both users
    const userToUpdate = await this.getUserById(userIdToUpdate);
    const requestingUser = await this.getUserById(requestingUserId);

    if (!userToUpdate || !requestingUser) {
      return { isValid: false, error: 'User not found' };
    }

    // Prevent role changes that would leave organization without admin
    if (userToUpdate.role === 'organization_admin' && newRole !== 'organization_admin') {
      const adminCount = await this.getOrganizationAdminCount(organizationId);
      if (adminCount <= 1) {
        return { isValid: false, error: 'Cannot remove the last organization admin' };
      }
    }

    // Validate requesting user can assign this role
    if (newRole === 'organization_admin' && requestingUser.role !== 'organization_admin') {
      return { isValid: false, error: 'Only organization admins can assign admin roles' };
    }

    return { isValid: true };
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private isValidColor(color: string): boolean {
    const colorRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
    return colorRegex.test(color);
  }

  private isValidDomain(domain: string): boolean {
    const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\.[a-zA-Z]{2,}$/;
    return domainRegex.test(domain);
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  private getDefaultOrganizationSettings(type: OrganizationType): any {
    // Return default settings based on organization type
    return {
      branding: { logo: '', colors: { primary: '#007bff', secondary: '#6c757d', accent: '#28a745', background: '#ffffff', text: '#212529' }, fonts: { primary: 'Inter', secondary: 'Inter', sizes: { heading: '2rem', body: '1rem', caption: '0.875rem' } }, customization: 'basic' },
      features: { aiAssistant: true, periodPrediction: true, symptomTracking: true, moodJournal: true, healthIntegration: false, voiceInput: false, analytics: type === 'healthcare_clinic', customization: 'basic' },
      security: { encryption: { atRest: true, inTransit: true, keyManagement: 'managed' }, authentication: { twoFactor: false, sessionTimeout: 8, passwordPolicy: { minLength: 8, requireSpecialChars: true, requireNumbers: true, requireUppercase: true, expirationDays: 90 }, sso: { enabled: false, providers: [], autoProvisioning: false } }, dataAccess: { roleBasedAccess: true, fieldLevelSecurity: false, auditTrail: true, dataAnonymization: true }, auditLogging: true },
      integrations: { healthcare: [], fitness: [], calendar: [], api: [] },
      dataRetention: { defaultRetention: 2555, medicalDataRetention: 3650, analyticsRetention: 1095, autoDelete: false, backupSettings: { frequency: 'daily', retention: 30, encryption: true, offsite: true } }
    };
  }

  private getDefaultWhiteLabelConfig(): WhiteLabelConfig {
    return {
      logoUrl: '',
      primaryColor: '#007bff',
      secondaryColor: '#6c757d',
      companyName: 'MyCycleCare',
      favicon: '/favicon.ico',
      hideOriginalBranding: false
    };
  }

  // Database interaction methods (would be implemented with actual database)
  private async isOrganizationNameAvailable(name: string): Promise<boolean> {
    console.log('Checking if organization name is available:', name);
    return true; // Placeholder
  }

  private async getSubscriptionPlan(planId: string): Promise<SubscriptionPlan | null> {
    console.log('Getting subscription plan:', planId);
    // Return a default plan for now
    return {
      id: planId,
      name: 'Professional',
      tier: 'professional',
      features: [],
      userLimit: 100,
      storageLimit: 10000,
      aiRequestLimit: 1000,
      price: { basePrice: 99, perUserPrice: 10, currency: 'USD', discounts: [] },
      billingCycle: 'monthly'
    };
  }

  private async saveOrganization(organization: Organization): Promise<Organization> {
    console.log('Saving organization:', organization.id);
    return organization;
  }

  private async createOrganizationAdmin(organizationId: string, email: string, name: string): Promise<User> {
    console.log('Creating organization admin:', email, 'for organization:', organizationId);
    // Return placeholder user
    return {
      id: this.generateId(),
      name,
      email,
      role: 'organization_admin',
      organizationId,
      cycleData: [],
      moodEntries: [],
      preferences: {} as any,
      aiProfile: {} as any,
      healthProfile: {} as any,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
      isActive: true
    };
  }

  private async getOrganizationById(id: string): Promise<Organization | null> {
    console.log('Getting organization by ID:', id);
    return null; // Placeholder
  }

  private async hasOrganizationPermission(
    userId: string,
    organizationId: string,
    permission: string
  ): Promise<boolean> {
    console.log('Checking permission:', permission, 'for user:', userId, 'in organization:', organizationId);
    return true; // Placeholder
  }

  private async getUsersByOrganization(
    organizationId: string,
    filters?: any
  ): Promise<{ users: User[]; total: number; page: number; limit: number }> {
    console.log('Getting users for organization:', organizationId, 'with filters:', filters);
    return { users: [], total: 0, page: 1, limit: 10 }; // Placeholder
  }

  private async findUserByEmailInOrganization(email: string, organizationId: string): Promise<User | null> {
    console.log('Finding user by email in organization:', email, organizationId);
    return null; // Placeholder
  }

  private async getOrganizationUserCount(organizationId: string): Promise<number> {
    console.log('Getting user count for organization:', organizationId);
    return 0; // Placeholder
  }

  private async createUserInvite(
    organizationId: string,
    email: string,
    role: UserRole,
    invitedBy: string,
    message?: string
  ): Promise<any> {
    console.log('Creating user invite:', { organizationId, email, role, invitedBy, message });
    return { id: this.generateId() }; // Placeholder
  }

  private async sendInviteEmail(invite: any): Promise<void> {
    console.log('Sending invite email:', invite);
  }

  private async getUserById(userId: string): Promise<User | null> {
    console.log('Getting user by ID:', userId);
    return null; // Placeholder
  }

  private async removeUserFromOrganization(userId: string, organizationId: string): Promise<void> {
    console.log('Removing user from organization:', userId, organizationId);
  }

  private async updateUserRoleInOrganization(
    userId: string,
    organizationId: string,
    newRole: UserRole
  ): Promise<User> {
    console.log('Updating user role in organization:', userId, organizationId, newRole);
    return {} as User; // Placeholder
  }

  private async getOrganizationAdminCount(organizationId: string): Promise<number> {
    console.log('Getting admin count for organization:', organizationId);
    return 1; // Placeholder
  }

  private async generateOrganizationAnalytics(organizationId: string, timeframe: string): Promise<any> {
    console.log('Generating analytics for organization:', organizationId, 'timeframe:', timeframe);
    return {}; // Placeholder
  }
}

export default OrganizationService;
