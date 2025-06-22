// pages/court-view/court-view.js
Page({
    data: {
      student_id: '',
      days: [],
      daystrings: [],
      courtNames: ["场地1", "场地2", "场地3", "场地4", "场地5", "场地6"],
      weekCourtSlots: [],
      hours: [],
      exchangeable_courtid: [],
      teamupable_courtid: [],
      receivable_courtid: [],
      placeName: '嘉定羽毛球场',
      statColor: {
        '接受送场': '#FFCC00',
        '组队拼场': '#CC99CC',
        '我的场地': '#99CCFF',
        '交换场地': '#FF9999'
      },
      curDay: 0,
      statusOptions: ['接受送场', '组队拼场', '我的场地', '交换场地'],
      selectedStatus: '',
      filteredCourtSlots: [],
      overlayImage: '',
    },
  
    async onLoad() {
      try {
        const res = wx.getStorageSync('student_id');
        this.setData({ student_id: res });
        this.initSlot();
        this.initDays();
        await this.loadInitialData();
      } catch (err) {
        wx.showToast({ title: '未登录或学号未找到', icon: 'none' });
      }
    },
  
    // 初始化日期数据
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
        daystrings.push(`${year}/${month}/${day}`);
      }
  
      this.setData({ days, daystrings });
    },
  
    // 初始化空数据槽
    initSlot() {
      const weekCourtSlots = Array(7).fill().map(() => []);
      this.setData({ weekCourtSlots });
    },
  
    // 加载所有初始数据
    async loadInitialData() {
      wx.showLoading({ title: '加载中...', mask: true });
      
      try {
        const [{ Data: courts }, { Data: exchange }, { Data: teamup }, { Data: receive }] = await Promise.all([
          this.fetchCourts(),
          this.fetchExchangeableCourts(),
          this.fetchTeamupableCourts(),
          this.fetchReceiveableCourts()
        ]);
  
        this.processCourtData(courts?.courts || []);
        this.processSpecialCourts(exchange?.requests || [], '交换场地');
        this.processSpecialCourts(teamup?.requests || [], '组队拼场');
        this.processSpecialCourts(receive?.requests || [], '接受送场');
  
        this.setData({
          hours: Array.from({ length: 13 }, (_, i) => `${i + 9}:00`.padStart(5, '0'))
        });
      } catch (error) {
        console.error('数据加载失败:', error);
        wx.showToast({ title: '数据加载失败', icon: 'none' });
      } finally {
        wx.hideLoading();
      }
    },
  
    // 获取我的场地数据
    async fetchCourts() {
      const { request } = await import('../../utils/api');
      return request({
        urlPath: '/ListCourts',
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 100,
          all_student: false
        }
      });
    },
  
    // 获取可交换场地
    async fetchExchangeableCourts() {
      const { request } = await import('../../utils/api');
      return request({
        urlPath: '/ListCourtRequest',
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 100,
          from_self: true,
          status: ['Pending']
        }
      });
    },
  
    // 获取可拼场场地
    async fetchTeamupableCourts() {
      const { request } = await import('../../utils/api');
      return request({
        urlPath: '/ListCourtOfferRequest',
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 100,
          from_self: true,
          status: ['pending']
        }
      });
    },
  
    // 获取可接受送场
    async fetchReceiveableCourts() {
      const { request } = await import('../../utils/api');
      return request({
        urlPath: '/ListCourtOfferRequest',
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 100,
          from_self: false,
          status: ['pending']
        }
      });
    },
  
    // 处理场地数据
    processCourtData(courts) {
      const { weekCourtSlots, courtNames } = this.data;
      
      courts.forEach(court => {
        const courtId = courtNames.indexOf(court.court_no);
        if (courtId !== -1) {
          weekCourtSlots[0].push({
            ...court,
            courtId,
            timeId: court.time,
            status: '我的场地'
          });
        }
      });
  
      this.setData({ weekCourtSlots });
    },
  
    // 处理特殊场地数据
    processSpecialCourts(requests, status) {
      const courtIds = requests.map(req => 
        status === '交换场地' ? req.ex_court_id : req.target_court_id
      );
      
      this.courtid2weekslot(courtIds, status);
    },
  
    // ID转换方法
    courtid2weekslot(id_list, status) {
      const { weekCourtSlots, days } = this.data;
      
      id_list.forEach(id => {
        const parts = id.split('-');
        const idDay = `${parts[2]}/${parts[3]}`;
        
        for (let dayIdx = 0; dayIdx < days.length; dayIdx++) {
          if (days[dayIdx].date === idDay) {
            weekCourtSlots[dayIdx].push({
              Court_id: id,
              timeId: Number(parts[4]),
              courtId: Number(parts[5]),
              status
            });
            break;
          }
        }
      });
  
      this.setData({ weekCourtSlots });
    },
  
    // 切换日期
    changeNav(event) {
      const newIndex = event.currentTarget.dataset.index;
      this.setData({ curDay: newIndex });
    },
  
    // 状态筛选变化
    onStatusChange(e) {
      const selectedStatus = e.detail.value;
      const overlayMap = {
        '接受送场': '/images/SendLogo.png',
        '组队拼场': '/images/JoinLogo.png',
        '我的场地': '/images/MyCourt.png',
        '交换场地': '/images/ChangeLogo.png'
      };
  
      this.setData({ 
        selectedStatus,
        overlayImage: overlayMap[selectedStatus] || ''
      });
  
      this.updateFilteredCourtSlots(selectedStatus);
    },
  
    // 更新筛选后的场地数据
    updateFilteredCourtSlots(selectedStatus) {
      const { weekCourtSlots, curDay } = this.data;
      const filteredSlots = weekCourtSlots[curDay].map(item => ({
        ...item,
        status: item.status === selectedStatus ? selectedStatus : ''
      }));
  
      this.setData({ filteredCourtSlots: filteredSlots });
    },
  
    // 场地块点击处理
    BlockClick(event) {
      const { status, courtid, timeid, datestring, ownername, schoolname, courtname } = event.currentTarget.dataset;
      if (!status) return wx.showToast({ title: '无法选择', icon: 'none' });
  
      const pageMap = {
        '接受送场': `/pages/acceptOffer/acceptOffer?courtname=${courtname}&schoolname=${schoolname}&date=${datestring}&ownername=${ownername}&timeid=${timeid}&courtid=${courtid}`,
        '组队拼场': `/pages/joinIn/joinIn?courtname=${courtname}&schoolname=${schoolname}&date=${datestring}&ownername=${ownername}&timeid=${timeid}&courtid=${courtid}`,
        '我的场地': `/pages/3-teamUp/teamUp?Court_id=${courtid}`,
        '交换场地': `/pages/2-exchange/index?Court_id=${courtid}`
      };
  
      wx.showModal({
        title: status,
        content: `是否${status}操作？`,
        success: (res) => res.confirm && wx.navigateTo({ url: pageMap[status] })
      });
    }
  });