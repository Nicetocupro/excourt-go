// pages/schedule-view/schedule-view.js
const { request } = require('../../utils/api.js');

Page({
  data: {
    schedules: [], // 存储最近一周的拼场信息
    selectedMembers: [] // 存储当前选中的队员列表
  },

  onLoad: async function () {
    try {
      await this.loadRecentSchedules();
    } catch (err) {
      wx.showToast({ title: '加载拼场数据失败', icon: 'none' });
    }
  },

  // 加载最近一周的拼场信息
  async loadRecentSchedules() {
    const today = new Date();
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(today.getDate() - 7);

    try {
      const res = await request({
        urlPath: '/ListCourtOfferRequest', // 假设后端接口为 ListCourtOfferRequest
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 100,
          from_self: true,
          status: ['accepted'] // 假设已结束的拼场状态为 accepted
        }
      });

      if (res.ecode === 0 && res.Data) {
        const schedulesData = res.Data.requests.map(req => ({
          id: req.id,
          date: req.updated_at.split('T')[0], // 格式化日期
          time: req.updated_at.split('T')[1].substring(0, 5), // 格式化时间
          status: req.status === 'accepted' ? '已结束' : req.status
        }));

        // 过滤最近一周的数据
        const filteredSchedules = schedulesData.filter(schedule => {
          const scheduleDate = new Date(schedule.date);
          return scheduleDate >= oneWeekAgo && schedule.status === '已结束';
        });

        this.setData({ schedules: filteredSchedules });
      } else {
        wx.showToast({ title: '获取拼场数据失败', icon: 'none' });
      }
    } catch (err) {
      wx.showToast({ title: '请求失败，请稍后再试', icon: 'none' });
      console.error("获取拼场数据失败:", err);
    }
  },

  // 查看队员信息
  async viewTeamMembers(e) {
    const scheduleId = e.currentTarget.dataset.id;

    try {
      const res = await request({
        urlPath: '/GetTeamMembers', // 假设后端接口为 GetTeamMembers
        method: 'POST',
        data: {
          request_id: scheduleId
        }
      });

      if (res.ecode === 0 && res.Data) {
        const membersData = res.Data.members.map(member => ({
          studentId: member.student_id,
          studentName: member.student_name
        }));

        this.setData({ selectedMembers: membersData });
      } else {
        wx.showToast({ title: '获取队员信息失败', icon: 'none' });
      }
    } catch (err) {
      wx.showToast({ title: '请求失败，请稍后再试', icon: 'none' });
      console.error("获取队员信息失败:", err);
    }
  },

  // 跳转到评价页面
  goToEvaluation(e) {
    const studentId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/3-evaluation/evaluation?studentId=${studentId}`
    });
  }
});