// pages/court-view/court-view.js
const { request } = require('../../utils/api.js');

Page({
  data: {
    student_id: '',
    days: [],
    daystrings: [],
    courtNames: [],
    weekCourtSlots: [],
    hours: [],
    exchangeable_courtid: [],
    teamupable_courtid: [],
    receivable_courtid: [],
    placeName: '',
    statColor: {
      '接受送场': '#FFCC00',
      '组队拼场': '#CC99CC',
      '我的场地': '#99CCFF',
      '交换场地': '#FF9999'
    },
    curDay: 0,
    statusOptions: ['接受送场', '组队拼场', '我的场地', '交换场地'],
    selectedStatus: '', // 当前选中的状态
    filteredCourtSlots: [], // 根据状态筛选后的场地数据
    overlayImage: '',
  },

  onLoad: async function () {
    try {
      const res = await wx.getStorageSync({ key: 'student_id' });
      this.initSlot();
      console.log('获取到学号:', res.data);
      this.setData({ student_id: res.data });
      this.setData({ placeName: '嘉定羽毛球场' });
      this.initDays();
      await this.getExchangeablecourts();
      await this.getTeamupablecourts();
      await this.getReceiveablecourts();
      await this.updateCourtGrid(new Date());
      console.log(this.data.weekCourtSlots);
    } catch (err) {
      wx.showToast({ title: '未登录或学号未找到', icon: 'none' });
    }
  },

  initDays() {
    const currentDate = new Date();
    const days = [];
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const daystrings = [];
    for (let i = 0; i < 7; i++) {
      const nextDate = new Date(currentDate);
      nextDate.setDate(currentDate.getDate() + i);
      const year = nextDate.getFullYear();
      const month = (nextDate.getMonth() + 1).toString().padStart(2, '0');
      const day = nextDate.getDate().toString().padStart(2, '0');
      const weekDay = weekdays[nextDate.getDay()];
      days.push({
        day: weekDay,
        date: month + '/' + day,
        active: i === 0
      });
      daystrings.push(year + '/' + month + '/' + day);
    }
    this.setData({ days, daystrings });
  },

  selectDay(e) {
    const index = e.currentTarget.dataset.index;
    const days = this.data.days.map((day, i) => {
      day.active = i === index;
      return day;
    });
    this.setData({ days });
    this.updateCourtGrid(new Date(new Date().setDate(new Date().getDate() + index)));
  },

  async updateCourtGrid(date) {
    try {
      const res = await request({
        urlPath: '/ListCourts', // 假设后端接口为 ListCourts
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 100,
          all_student: false
        }
      });

      if (res.ecode === 0 && res.Data) {
        const courts = res.Data.courts;
        const courtNames = ["场地1", "场地2", "场地3", "场地4", "场地5", "场地6"];
        const weekCourtSlots = this.data.weekCourtSlots;
        const hours = [];

        for (let hour = 9; hour <= 21; hour++) {
          hours.push(hour === 9 ? `0${hour}:00` : `${hour}:00`);
        }

        for (let i = 0; i < courts.length; i++) {
          for (let j = 0; j < courtNames.length; j++) {
            if (courtNames[j] === courts[i].court_no) courts[i].courtId = j;
          }
          courts[i].timeId = courts[i].time;
          courts[i].status = '我的场地';
          weekCourtSlots[courts[i].dayId].push(courts[i]);
        }

        this.setData({
          hours: hours,
          courtNames: courtNames,
          weekCourtSlots: weekCourtSlots
        });
      } else {
        wx.showToast({ title: '获取场地数据失败', icon: 'none' });
      }
    } catch (err) {
      wx.showToast({ title: '请求失败，请稍后再试', icon: 'none' });
      console.error("获取场地数据失败:", err);
    }
  },

  changeNav(event) {
    const newIndex = event.currentTarget.dataset.index;
    this.setData({ curDay: newIndex });
  },

  BlockClick(event) {
    const status = event.currentTarget.dataset.status;
    const slotdata = event.currentTarget.dataset;

    if (!status) {
      wx.showToast({ title: '无法选择', icon: 'none' });
      return;
    }

    switch (status) {
      case '接受送场':
        wx.showModal({
          title: '接受送场',
          content: '是否接受送场？',
          success(res) {
            if (res.confirm) {
              wx.navigateTo({
                url: `/pages/acceptOffer/acceptOffer?courtname=${slotdata.courtname}&schoolname=${slotdata.schoolname}&date=${slotdata.datestring}&ownername=${slotdata.ownername}&timeid=${slotdata.timeid}&courtid=${slotdata.courtid}`
              });
            } else {
              wx.showToast({ title: '取消接受送场操作', icon: 'none' });
            }
          }
        });
        break;

      case '组队拼场':
        wx.showModal({
          title: '组队拼场',
          content: '是否加入该场次？',
          success(res) {
            if (res.confirm) {
              wx.navigateTo({
                url: `/pages/joinIn/joinIn?courtname=${slotdata.courtname}&schoolname=${slotdata.schoolname}&date=${slotdata.datestring}&ownername=${slotdata.ownername}&timeid=${slotdata.timeid}&courtid=${slotdata.courtid}`
              });
            } else {
              wx.showToast({ title: '取消加入操作', icon: 'none' });
            }
          }
        });
        break;

      case '我的场地':
        wx.showModal({
          title: '我的场地',
          content: '是否查看已预约场地信息？',
          success(res) {
            if (res.confirm) {
              wx.navigateTo({
                url: `/pages/3-teamUp/teamUp?Court_id=${slotdata.courtid}`
              });
            } else {
              wx.showToast({ title: '取消查看场地信息', icon: 'none' });
            }
          }
        });
        break;

      case '交换场地':
        wx.showModal({
          title: '交换场地',
          content: '是否与该场次预约方交换场次？',
          success(res) {
            if (res.confirm) {
              wx.navigateTo({
                url: `/pages/2-exchange/index?Court_id=${slotdata.courtid}`
              });
            } else {
              wx.showToast({ title: '取消交换操作', icon: 'none' });
            }
          }
        });
        break;

      default:
        wx.showToast({ title: '未知状态', icon: 'none' });
        break;
    }
  },

  onStatusChange(e) {
    const selectedStatus = e.detail.value;
    this.setData({ selectedStatus });
    let overlayImage = '';
    switch (selectedStatus) {
      case '接受送场':
        overlayImage = '/images/SendLogo.png';
        break;
      case '组队拼场':
        overlayImage = '/images/JoinLogo.png';
        break;
      case '我的场地':
        overlayImage = '/images/MyCourt.png';
        break;
      case '交换场地':
        overlayImage = '/images/ChangeLogo.png';
        break;
      default:
        overlayImage = '';
    }
    this.setData({ overlayImage });
    this.updateFilteredCourtSlots(selectedStatus);
  },

  updateFilteredCourtSlots(selectedStatus) {
    const { weekCourtSlots, curDay } = this.data;
    if (!selectedStatus) {
      this.setData({ filteredCourtSlots: weekCourtSlots[curDay].map(item => ({ ...item, status: '' })) });
      return;
    }

    const filteredSlots = weekCourtSlots[curDay].map(item => {
      return {
        ...item,
        status: item.status === selectedStatus ? selectedStatus : ''
      };
    });

    this.setData({ filteredCourtSlots: filteredSlots });
  },

  async getExchangeablecourts() {
    try {
      const res = await request({
        urlPath: '/ListCourtRequest',
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 100,
          from_self: true,
          status: ['Pending']
        }
      });

      if (res.ecode === 0 && res.Data) {
        const court_ids_list = res.Data.requests.map(req => req.ex_court_id);
        this.data.exchangeable_courtid = court_ids_list;
        this.courtid2weekslot(this.data.exchangeable_courtid, "交换场地");
      } else {
        wx.showToast({ title: '获取可交换场地数据失败', icon: 'none' });
      }
    } catch (err) {
      wx.showToast({ title: '请求失败，请稍后再试', icon: 'none' });
      console.error("获取可交换场地数据失败:", err);
    }
  },

  async getTeamupablecourts() {
    try {
      const res = await request({
        urlPath: '/ListCourtOfferRequest',
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 100,
          from_self: true,
          status: ['pending']
        }
      });

      if (res.ecode === 0 && res.Data) {
        const court_ids_list = res.Data.requests.map(req => req.target_court_id);
        this.data.teamupable_courtid = court_ids_list;
        this.courtid2weekslot(this.data.teamupable_courtid, "组队拼场");
      } else {
        wx.showToast({ title: '获取可加入场数据失败', icon: 'none' });
      }
    } catch (err) {
      wx.showToast({ title: '请求失败，请稍后再试', icon: 'none' });
      console.error("获取可加入场数据失败:", err);
    }
  },

  async getReceiveablecourts() {
    try {
      const res = await request({
        urlPath: '/ListCourtOfferRequest',
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 100,
          from_self: false,
          status: ['pending']
        }
      });

      if (res.ecode === 0 && res.Data) {
        const court_ids_list = res.Data.requests.map(req => req.target_court_id);
        this.data.receiveable_courtid = court_ids_list;
        this.courtid2weekslot(this.data.receiveable_courtid, "接受送场");
      } else {
        wx.showToast({ title: '获取可加入场数据失败', icon: 'none' });
      }
    } catch (err) {
      wx.showToast({ title: '请求失败，请稍后再试', icon: 'none' });
      console.error("获取可加入场数据失败:", err);
    }
  },

  initSlot() {
    const weekCourtSlots = [];
    for (let day = 0; day < 7; day++) {
      const dailyslots = [];
      weekCourtSlots.push(dailyslots);
    }
    this.setData({ weekCourtSlots });
  },

  courtid2weekslot(id_list, sta) {
    const weekSlots = this.data.weekCourtSlots;
    for (let i = 0; i < id_list.length; i++) {
      const id = id_list[i];
      const parts = id.split('-');
      const idday = parts[2] + '/' + parts[3];
      let flag = 0;

      for (let j = 0; j < 7; j++) {
        if (this.data.days[j].date === idday) {
          weekSlots[j].push({
            Court_id: id,
            timeId: Number(parts[4]),
            courtId: Number(parts[5]),
            status: sta
          });
          flag = 1;
          break;
        }
      }

      if (flag) continue;
    }

    this.setData({ weekCourtSlots });
  }
});