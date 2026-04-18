const isDeadlinePassed = (deadline) => {
  if (!deadline) return false;
  
  const deadlineDate = new Date(deadline);
  const currentDate = new Date();
  
  return currentDate > deadlineDate;
};

const isValidDeadline = (deadline) => {
  if (!deadline) return true;
  
  const deadlineDate = new Date(deadline);
  const currentDate = new Date();
  
  return deadlineDate >= currentDate;
};

const isDeadlineBeforeEvent = (deadline, eventDate, eventTime) => {
  if (!deadline) return true;
  
  const deadlineDate = new Date(deadline);
  const eventDateTime = new Date(`${eventDate}T${eventTime}`);
  
  return deadlineDate <= eventDateTime;
};

const formatDeadlineForEmail = (deadline, locale = 'fr-FR') => {
  if (!deadline) return null;
  
  const deadlineDate = new Date(deadline);
  
  const formattedDate = deadlineDate.toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
  
  const formattedTime = deadlineDate.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
  
  return `${formattedDate} à ${formattedTime}`;
};

const getTimeUntilDeadline = (deadline) => {
  if (!deadline) return { hasDeadline: false };
  
  const deadlineDate = new Date(deadline);
  const currentDate = new Date();
  const timeDiff = deadlineDate.getTime() - currentDate.getTime();
  
  if (timeDiff <= 0) {
    return {
      hasDeadline: true,
      isPassed: true,
      timeRemaining: 0,
      days: 0,
      hours: 0,
      minutes: 0
    };
  }
  
  const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
  
  return {
    hasDeadline: true,
    isPassed: false,
    timeRemaining: timeDiff,
    days,
    hours,
    minutes
  };
};


module.exports = {
  isDeadlinePassed,
  isValidDeadline,
  isDeadlineBeforeEvent,
  formatDeadlineForEmail,
  getTimeUntilDeadline,
}; 