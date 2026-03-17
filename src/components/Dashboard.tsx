import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { EmployeePerformance } from '../types';
import { 
  TrendingUp, 
  Users, 
  DollarSign, 
  Calendar, 
  ThumbsUp, 
  LogOut,
  ChevronRight,
  Plus,
  BarChart3
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';

export default function Dashboard() {
  const [performances, setPerformances] = useState<EmployeePerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    month_date: new Date().toISOString().split('T')[0],
    consultations_count: 0,
    prev_month_consultations: 0,
    weekly_revenue_met: false,
    surgery_scheduled: false,
    google_reviews_count: 0,
    fixed_salary: 2500
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    const { data: { user } } = await supabase.auth.getUser();
    setUser(user);

    if (user) {
      const { data, error } = await supabase
        .from('employee_performance')
        .select('*')
        .order('month_date', { ascending: false });

      if (error) {
        console.error('Error fetching performance:', error);
        if (error.code === 'PGRST205') {
          setError('A tabela "employee_performance" não foi encontrada no seu Supabase. Por favor, execute as instruções SQL no arquivo SQL_INSTRUCTIONS.md.');
        } else {
          setError('Erro ao carregar dados do servidor.');
        }
      } else {
        setPerformances(data || []);
      }
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.reload();
  };

  const handleSavePerformance = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      // Get fresh user session to be 100% sure
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      
      if (!currentUser) {
        throw new Error('Usuário não autenticado.');
      }

      const payload = {
        ...formData,
        employee_id: currentUser.id,
        // Ensure month_date is just the YYYY-MM-01 to avoid duplicates for same month
        month_date: formData.month_date.substring(0, 7) + '-01'
      };

      console.log('Salvando performance:', payload);

      const { error } = await supabase
        .from('employee_performance')
        .upsert(payload, { onConflict: 'employee_id,month_date' });

      if (error) {
        console.error('Supabase error details:', error);
        throw error;
      }
      
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      console.error('Error saving performance:', err);
      alert(`Erro ao salvar dados: ${err.message || 'Verifique sua conexão'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const calculateBonus = (perf: EmployeePerformance) => {
    let bonus = 0;
    // Mais consultas que mês anterior (40)? (+100)
    if (perf.consultations_count > perf.prev_month_consultations && perf.consultations_count >= 40) {
      bonus += 100;
    }
    // Faturamento semanal > R$15.000 (+100)
    if (perf.weekly_revenue_met) {
      bonus += 100;
    }
    // Cirurgia agendada no mês (+100)
    if (perf.surgery_scheduled) {
      bonus += 100;
    }
    // 50 likes Google (comentários) +R$ 500
    if (perf.google_reviews_count >= 50) {
      bonus += 500;
    }
    return bonus;
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const formatMonth = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  };

  const currentMonthData = performances[0];
  const totalBonus = currentMonthData ? calculateBonus(currentMonthData) : 0;
  const totalEarnings = (currentMonthData?.fixed_salary || 2500) + totalBonus;

  const chartData = [...performances].reverse().map(p => ({
    month: new Date(p.month_date).toLocaleDateString('pt-BR', { month: 'short' }),
    bonus: calculateBonus(p),
    total: p.fixed_salary + calculateBonus(p)
  }));

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-xl border border-red-100 text-center">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <BarChart3 className="text-red-500" size={32} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Banco de Dados não Configurado</h2>
          <p className="text-slate-600 mb-6">{error}</p>
          <button 
            onClick={fetchData}
            className="w-full py-2 bg-slate-900 text-white font-bold rounded-lg hover:bg-slate-800 transition-colors"
          >
            Tentar Novamente
          </button>
          <button 
            onClick={handleLogout}
            className="w-full mt-2 py-2 text-slate-500 font-medium hover:text-slate-700 transition-colors"
          >
            Sair
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-sky-600 rounded-lg flex items-center justify-center">
              <TrendingUp className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-none">Clínicas Munareto</h1>
              <p className="text-xs text-slate-500">Dashboard de Performance</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <p className="text-sm font-medium text-slate-900">{user?.email}</p>
              <p className="text-xs text-slate-500">Colaborador</p>
            </div>
            <button 
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                <Calendar size={20} />
              </div>
              <span className="text-xs font-bold text-blue-600 uppercase">Mês Atual</span>
            </div>
            <p className="text-2xl font-bold text-slate-900">
              {currentMonthData ? formatMonth(currentMonthData.month_date) : 'Sem dados'}
            </p>
            <p className="text-sm text-slate-500 mt-1">Status das metas</p>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-sky-50 rounded-lg text-sky-600">
                <DollarSign size={20} />
              </div>
              <span className="text-xs font-bold text-sky-600 uppercase">Salário Fixo</span>
            </div>
            <p className="text-2xl font-bold text-slate-900">
              {formatCurrency(currentMonthData?.fixed_salary || 2500)}
            </p>
            <p className="text-sm text-slate-500 mt-1">Base contratual</p>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-amber-50 rounded-lg text-amber-600">
                <Plus size={20} />
              </div>
              <span className="text-xs font-bold text-amber-600 uppercase">Bônus Total</span>
            </div>
            <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalBonus)}</p>
            <p className="text-sm text-slate-500 mt-1">Ganhos extras no mês</p>
          </div>

          <div className="bg-sky-600 p-6 rounded-2xl shadow-lg shadow-sky-200">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-white/20 rounded-lg text-white">
                <TrendingUp size={20} />
              </div>
              <span className="text-xs font-bold text-white/80 uppercase">Total Estimado</span>
            </div>
            <p className="text-2xl font-bold text-white">{formatCurrency(totalEarnings)}</p>
            <p className="text-sm text-white/70 mt-1">Soma total do mês</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Table */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Detalhamento de Metas</h2>
                <button 
                  onClick={() => setIsModalOpen(true)}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-lg uppercase flex items-center gap-2 transition-colors"
                >
                  <Plus size={16} />
                  Adicionar Dados
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50/50 text-slate-500 text-xs font-bold uppercase tracking-wider">
                      <th className="px-6 py-4">Mês</th>
                      <th className="px-6 py-4 text-center">Consultas (+100)</th>
                      <th className="px-6 py-4 text-center">Faturamento (+100)</th>
                      <th className="px-6 py-4 text-center">Cirurgia (+100)</th>
                      <th className="px-6 py-4 text-center">Google (+500)</th>
                      <th className="px-6 py-4 text-right">Bônus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {performances.map((perf) => {
                      const bonus = calculateBonus(perf);
                      const goals = {
                        consultations: perf.consultations_count > perf.prev_month_consultations && perf.consultations_count >= 40,
                        revenue: perf.weekly_revenue_met,
                        surgery: perf.surgery_scheduled,
                        google: perf.google_reviews_count >= 50
                      };

                      return (
                        <tr key={perf.id} className="hover:bg-slate-50 transition-colors group">
                          <td className="px-6 py-4">
                            <p className="text-sm font-bold text-slate-900">{formatMonth(perf.month_date)}</p>
                            <p className="text-xs text-slate-400">Salário: {formatCurrency(perf.fixed_salary)}</p>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <div className={`inline-flex items-center justify-center w-8 h-8 rounded-full ${goals.consultations ? 'bg-sky-100 text-sky-600' : 'bg-slate-100 text-slate-400'}`}>
                              {goals.consultations ? <ThumbsUp size={16} /> : <Plus size={16} className="rotate-45" />}
                            </div>
                            <p className="text-[10px] mt-1 text-slate-400">{perf.consultations_count} vs {perf.prev_month_consultations}</p>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <div className={`inline-flex items-center justify-center w-8 h-8 rounded-full ${goals.revenue ? 'bg-sky-100 text-sky-600' : 'bg-slate-100 text-slate-400'}`}>
                              {goals.revenue ? <ThumbsUp size={16} /> : <Plus size={16} className="rotate-45" />}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <div className={`inline-flex items-center justify-center w-8 h-8 rounded-full ${goals.surgery ? 'bg-sky-100 text-sky-600' : 'bg-slate-100 text-slate-400'}`}>
                              {goals.surgery ? <ThumbsUp size={16} /> : <Plus size={16} className="rotate-45" />}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <div className={`inline-flex items-center justify-center w-8 h-8 rounded-full ${goals.google ? 'bg-sky-100 text-sky-600' : 'bg-slate-100 text-slate-400'}`}>
                              {goals.google ? <ThumbsUp size={16} /> : <Plus size={16} className="rotate-45" />}
                            </div>
                            <p className="text-[10px] mt-1 text-slate-400">{perf.google_reviews_count} likes</p>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <span className="text-sm font-bold text-sky-600">{formatCurrency(bonus)}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Chart */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-slate-900">Evolução de Ganhos</h2>
                <BarChart3 className="text-slate-400" size={20} />
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                      dataKey="month" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      dy={10}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      tickFormatter={(value) => `R$${value}`}
                    />
                    <Tooltip 
                      cursor={{ fill: '#f8fafc' }}
                      contentStyle={{ 
                        borderRadius: '12px', 
                        border: 'none', 
                        boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' 
                      }}
                    />
                    <Bar dataKey="total" radius={[6, 6, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={index === chartData.length - 1 ? '#0284c7' : '#94a3b8'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Sidebar / Info */}
          <div className="space-y-6">
            <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Users size={20} className="text-sky-400" />
                Regras de Bonificação
              </h3>
              <ul className="space-y-4">
                <li className="flex gap-3">
                  <div className="mt-1 w-5 h-5 rounded-full bg-sky-500/20 flex items-center justify-center flex-shrink-0">
                    <div className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">Consultas (+ R$ 100)</p>
                    <p className="text-xs text-slate-400">
                      Superar {currentMonthData?.prev_month_consultations || 0} consultas (mês anterior) e atingir mínimo de 40.
                    </p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <div className="mt-1 w-5 h-5 rounded-full bg-sky-500/20 flex items-center justify-center flex-shrink-0">
                    <div className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">Faturamento (+ R$ 100)</p>
                    <p className="text-xs text-slate-400">Faturamento semanal superior a R$ 15.000.</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <div className="mt-1 w-5 h-5 rounded-full bg-sky-500/20 flex items-center justify-center flex-shrink-0">
                    <div className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">Cirurgias (+ R$ 100)</p>
                    <p className="text-xs text-slate-400">Pelo menos uma cirurgia agendada no mês.</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <div className="mt-1 w-5 h-5 rounded-full bg-sky-500/20 flex items-center justify-center flex-shrink-0">
                    <div className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">Google Reviews (+ R$ 500)</p>
                    <p className="text-xs text-slate-400">Atingir 50 ou mais novos likes/comentários no Google.</p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h3 className="font-bold text-slate-900 mb-4">Dicas de Performance</h3>
              <div className="space-y-4">
                <div className="p-4 bg-sky-50 rounded-xl border border-sky-100">
                  <p className="text-xs font-bold text-sky-700 uppercase mb-1">Dica do Mês</p>
                  <p className="text-sm text-sky-800 italic">"O segredo do sucesso é a constância no atendimento de excelência."</p>
                </div>
                <button className="w-full py-3 px-4 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-sm font-bold transition-colors flex items-center justify-between">
                  Ver materiais de apoio
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Add Performance Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="text-lg font-bold text-slate-900">Registrar Performance</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <Plus size={24} className="rotate-45" />
              </button>
            </div>
            
            <form onSubmit={handleSavePerformance} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Mês de Referência</label>
                  <input 
                    type="month" 
                    required
                    value={formData.month_date.substring(0, 7)}
                    onChange={(e) => setFormData({...formData, month_date: e.target.value + '-01'})}
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-sky-500 outline-none"
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Consultas no Mês</label>
                  <input 
                    type="number" 
                    value={formData.consultations_count}
                    onChange={(e) => setFormData({...formData, consultations_count: parseInt(e.target.value) || 0})}
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-sky-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Consultas Mês Anterior</label>
                  <input 
                    type="number" 
                    value={formData.prev_month_consultations}
                    onChange={(e) => setFormData({...formData, prev_month_consultations: parseInt(e.target.value) || 0})}
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-sky-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Google Reviews (Likes)</label>
                  <input 
                    type="number" 
                    value={formData.google_reviews_count}
                    onChange={(e) => setFormData({...formData, google_reviews_count: parseInt(e.target.value) || 0})}
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-sky-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Salário Fixo (R$)</label>
                  <input 
                    type="number" 
                    value={formData.fixed_salary}
                    onChange={(e) => setFormData({...formData, fixed_salary: parseInt(e.target.value) || 0})}
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-sky-500 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <label className="flex items-center gap-3 p-3 border border-slate-100 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors">
                  <input 
                    type="checkbox" 
                    checked={formData.weekly_revenue_met}
                    onChange={(e) => setFormData({...formData, weekly_revenue_met: e.target.checked})}
                    className="w-5 h-5 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <div>
                    <p className="text-sm font-bold text-slate-900">Faturamento semanal {'>'} R$ 15.000</p>
                    <p className="text-xs text-slate-500">Marque se atingiu esta meta em alguma semana.</p>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 border border-slate-100 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors">
                  <input 
                    type="checkbox" 
                    checked={formData.surgery_scheduled}
                    onChange={(e) => setFormData({...formData, surgery_scheduled: e.target.checked})}
                    className="w-5 h-5 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <div>
                    <p className="text-sm font-bold text-slate-900">Cirurgia Agendada</p>
                    <p className="text-xs text-slate-500">Marque se houve pelo menos uma cirurgia no mês.</p>
                  </div>
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2 px-4 border border-slate-200 text-slate-600 font-bold rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-2 px-4 bg-sky-600 text-white font-bold rounded-lg hover:bg-sky-700 transition-colors disabled:opacity-50"
                >
                  {isSaving ? 'Salvando...' : 'Salvar Dados'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
