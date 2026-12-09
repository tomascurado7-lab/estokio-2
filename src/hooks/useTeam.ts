import { useState, useEffect } from 'react';
import { TeamMember } from '../types';

export const INITIAL_TEAM: TeamMember[] = [
  {
    id: 'team-1',
    name: 'Chef Rafael',
    role: 'Chef Executivo',
    email: 'rafael@restaurantecentral.mz',
    phone: '+258 84 900 1200',
    avatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD2-Fu1-Mau2_DmmkxeL-ODN8mR_ENuHq5YmcI1Mz_WpRTn606iGT-AFQcgPeEDHtx_r8HMi1oF9Cidmede3hqhuYONOE8g9iUTEvKBaHdPkICqin_CVKjw1q26oWLVzhe8GxNhLSM1gMEgABFReoRUnUsXy2H0lxK8_YXekS4Bo3yVY42D9p_5ZgR4XljYhs29CoJsmYHZney0oXIaKJCdshb7SoVRzrWMNHOA7RwP',
    status: 'ativo',
    permissions: {
      stock: { view: true, edit: true, approve: true },
      receptions: { view: true, edit: true, approve: true },
      waste: { view: true, edit: true, approve: true },
      reports: { view: true, edit: true, approve: true }
    }
  },
  {
    id: 'team-2',
    name: 'Amélia Sitoe',
    role: 'Sub-Chef',
    email: 'amelia.sitoe@restaurantecentral.mz',
    phone: '+258 84 411 9820',
    avatarUrl: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=150&auto=format&fit=crop',
    status: 'ativo',
    permissions: {
      stock: { view: true, edit: true, approve: false },
      receptions: { view: true, edit: true, approve: true },
      waste: { view: true, edit: true, approve: false },
      reports: { view: true, edit: false, approve: false }
    }
  },
  {
    id: 'team-3',
    name: 'João Macamo',
    role: 'Barista',
    email: 'joao.macamo@restaurantecentral.mz',
    phone: '+258 82 770 4531',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop',
    status: 'ativo',
    permissions: {
      stock: { view: true, edit: true, approve: false },
      receptions: { view: true, edit: true, approve: false },
      waste: { view: true, edit: true, approve: false },
      reports: { view: false, edit: false, approve: false }
    }
  },
  {
    id: 'team-4',
    name: 'Carlos Cossa',
    role: 'Gerente',
    email: 'carlos.cossa@restaurantecentral.mz',
    phone: '+258 87 320 1199',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop',
    status: 'ativo',
    permissions: {
      stock: { view: true, edit: true, approve: true },
      receptions: { view: true, edit: true, approve: true },
      waste: { view: true, edit: true, approve: true },
      reports: { view: true, edit: true, approve: true }
    }
  },
  {
    id: 'team-5',
    name: 'Tomás Mondlane',
    role: 'Cozinheiro',
    email: 'tomas.m@restaurantecentral.mz',
    phone: '+258 84 551 0987',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop',
    status: 'ativo',
    permissions: {
      stock: { view: true, edit: false, approve: false },
      receptions: { view: true, edit: true, approve: false },
      waste: { view: true, edit: true, approve: false },
      reports: { view: false, edit: false, approve: false }
    }
  }
];

export const useTeam = () => {
  const [team, setTeam] = useState<TeamMember[]>(() => {
    try {
      const saved = localStorage.getItem('estokio_team');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return INITIAL_TEAM;
  });

  useEffect(() => {
    localStorage.setItem('estokio_team', JSON.stringify(team));
  }, [team]);

  const addMember = (memberData: Omit<TeamMember, 'id'>) => {
    const newMember: TeamMember = {
      ...memberData,
      id: `team-${Date.now()}`
    };
    setTeam(prev => [...prev, newMember]);
    return newMember;
  };

  const updateMember = (id: string, updates: Partial<TeamMember>) => {
    setTeam(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m));
  };

  const removeMember = (id: string) => {
    setTeam(prev => prev.filter(m => m.id !== id));
  };

  const togglePermission = (
    memberId: string,
    module: keyof TeamMember['permissions'],
    type: 'view' | 'edit' | 'approve'
  ) => {
    setTeam(prev =>
      prev.map(m => {
        if (m.id === memberId) {
          return {
            ...m,
            permissions: {
              ...m.permissions,
              [module]: {
                ...m.permissions[module],
                [type]: !m.permissions[module][type]
              }
            }
          };
        }
        return m;
      })
    );
  };

  return {
    team,
    addMember,
    updateMember,
    removeMember,
    togglePermission
  };
};
