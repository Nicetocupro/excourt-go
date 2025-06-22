// pages/6.5-MyClaim/MyClaim.js
Page({
  data: {
    Student_id: '',
    historyRecords: [],
    loading: false
  },

  async onLoad() {
    try {
      const res = wx.getStorageSync('student_id');
      this.setData({ Student_id: res });
      await this.fetchHistoryRecords();
    } catch (err) {
      wx.showToast({ title: '未登录或学号未找到', icon: 'none' });
    }
  },

  async fetchHistoryRecords() {
    this.setData({ loading: true });
    
    try {
      const { request } = await import('../../utils/api');
      const res = await request({
        urlPath: '/GetApplyRecords',
        method: 'POST',
        data: {
          student_id: this.data.Student_id,
          // 可添加分页参数
          // page_number: 1,
          // page_size: 20
        }
      });

      if (res.ecode === 0) {
        this.processRecords(res.Data?.records || []);
      } else {
        wx.showToast({ title: res.msg || '获取数据失败', icon: 'none' });
      }
    } catch (err) {
      wx.showToast({ title: '网络请求失败', icon: 'none' });
      console.error("获取历史记录失败:", err);
    } finally {
      this.setData({ loading: false });
    }
  },

  processRecords(records) {
    const processed = records.map(item => ({
      ...item,
      // 处理court_id格式
      courtParts: this.parseCourtId(item.court_id),
      // 添加状态显示文本
      statusText: this.getStatusText(item.status)
    }));
    this.setData({ historyRecords: processed });
  },

  parseCourtId(courtId) {
    const parts = courtId.split('-');
    return {
      prefix: parts[0],
      year: parts[1],
      month: parts[2],
      day: parts[3],
      timeSlot: parts[4],
      courtNo: parseInt(parts[5]) + 1 // 场地号+1
    };
  },

  getStatusText(status) {
    const statusMap = {
      'pending': '审核中',
      'approved': '已通过',
      'rejected': '已拒绝'
      // 可根据实际状态补充
    };
    return statusMap[status] || status;
  }
});