const mailjet = require('node-mailjet');

const mailjetClient = mailjet.apiConnect(
    process.env.MAILJET_API_KEY,
    process.env.MAILJET_SECRET_KEY
);

const sendTemplatedEmail = async (toEmail, toName, subject, templateId, variables) => {
    try {
        const result = await mailjetClient
            .post('send', { version: 'v3.1' })
            .request({
                Messages: [
                    {
                        From: {
                            Email: process.env.MAILJET_SENDER_EMAIL,
                            Name: 'AfterWorkly'
                        },
                        To: [{ Email: toEmail, Name: toName }],
                        TemplateID: templateId,
                        TemplateLanguage: true,
                        Subject: subject,
                        Variables: variables
                    }
                ]
            });

        console.log('✅ Templated email sent:', result.body.Messages[0].Status);

    } catch (err) {
        console.error('❌ Templated email error:', err.response?.body || err.message);
        throw err;
    }
};


const sendTemplatedEmailForOutsiders = async (toEmail, toName, subject, templateId, variables) => {
    try {
        const result = await mailjetClient
            .post('send', { version: 'v3.1' })
            .request({
                Messages: [
                    {
                        From: {
                            Email: process.env.MAILJET_SENDER_EMAIL,
                            Name: 'AfterWorkly'
                        },
                        To: [{ Email: toEmail, Name: toName }],
                        TemplateID: templateId,
                        TemplateLanguage: true,
                        Subject: subject,
                        Variables: variables
                    }
                ]
            });

        console.log('✅ Templated email sent:', result.body.Messages[0].Status);

    } catch (err) {
        console.error('❌ Templated email error:', err.response?.body || err.message);
        throw err;
    }
};




module.exports = {
    sendTemplatedEmail,
    sendTemplatedEmailForOutsiders
}

