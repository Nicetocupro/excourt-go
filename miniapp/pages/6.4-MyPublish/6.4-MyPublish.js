const { request } = require('../../utils/api');

Page({
  data: {
    Student_id: '',
    historyRecords: [] // 初始为空，由后端数据填充
  },

  onLoad() {
    wx.getStorage({
      key: 'student_id',
      success: (res) => {
        this.setData({ Student_id: res.data });
        console.log(this.data.Student_id);
        this.fetchHistoryRecords();
      },
      fail: () => {
        wx.showToast({ title: '未登录或学号未找到', icon: 'none' });
      }
    });
  },

  async fetchHistoryRecords() {
    try {
      const res = await request({
        urlPath: '/ListCourtRequest', // 示例使用已有接口路径，请替换为你实际使用的路径
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 100,
          from_self: true,
          status: ['Pending', 'Accepted', 'Rejected']
        }
      });

      if (res.ecode === 0 && res.Data && Array.isArray(res.Data.requests)) {
        const records = res.Data.requests.map(item => ({
          court_id: item.ex_court_id || item.target_court_id || '', // 根据实际字段调整
          source: item.status === 'Pending' ? 'Exchangecourt' : 'Offercourt', // 简单映射
          status: item.status
        }));

        for (let i = 0; i < records.length; i++) {
          const parts = records[i].court_id.split('-');
          records[i].courtid_split = parts;
          if (parts[5]) parts[5] = String(Number(parts[5]) + 1); // 场地编号+1
        }

        this.setData({ historyRecords: records });
      } else {
        wx.showToast({ title: '获取数据失败', icon: 'none' });
      }
    } catch (err) {
      console.error("获取历史记录失败:", err);
      wx.showToast({ title: '请求失败，请稍后再试', icon: 'none' });
    }
  }
});