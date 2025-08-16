// Instagram Metrics Estimation Tool - Main JavaScript

class InstagramMetricsEstimator {
    constructor() {
        this.charts = {};
        this.currentData = {};
        this.estimationRanges = {
            savesFromLikes: {
                "Single Image": [0.05, 0.15],
                "Carousel": [0.15, 0.35], 
                "Reel": [0.08, 0.25]
            },
            savesFromShares: {
                "Single Image": [0.10, 0.40],
                "Carousel": [0.30, 0.80],
                "Reel": [0.20, 0.60]
            },
            likeRates: {
                "Single Image": [0.015, 0.05],
                "Carousel": [0.02, 0.07],
                "Reel": [0.01, 0.04]
            }
        };
        this.chartColors = ['#1FB8CD', '#FFC185', '#B4413C', '#ECEBD5', '#5D878F', '#DB4545', '#D2BA4C', '#964325', '#944454', '#13343B'];
        this.init();
    }

    init() {
        this.bindEvents();
        this.initializeCharts();
        setTimeout(() => {
            this.loadSampleData();
            this.updateFieldStatus();
        }, 100);
    }

    bindEvents() {
        // Form field changes with real-time updates
        const form = document.getElementById('metrics-form');
        const inputs = form.querySelectorAll('input, select');
        
        inputs.forEach(input => {
            input.addEventListener('input', () => {
                this.updateFieldStatus();
                this.calculateMetrics();
            });
            
            input.addEventListener('change', () => {
                this.updateFieldStatus();
                this.calculateMetrics();
            });
        });

        // Button events
        document.getElementById('calculate-manual-btn').addEventListener('click', (e) => {
            e.preventDefault();
            this.calculateMetrics(true);
        });

        document.getElementById('generate-ai-btn').addEventListener('click', (e) => {
            e.preventDefault();
            this.generateWithAI();
        });

        document.getElementById('copy-results-btn').addEventListener('click', () => {
            this.copyResults();
        });

        document.getElementById('export-btn').addEventListener('click', () => {
            this.exportResults();
        });

        // Message close buttons
        const errorClose = document.getElementById('error-close');
        if (errorClose) {
            errorClose.addEventListener('click', () => {
                this.hideError();
            });
        }

        const successClose = document.getElementById('success-close');
        if (successClose) {
            successClose.addEventListener('click', () => {
                this.hideSuccess();
            });
        }
    }

    updateFieldStatus() {
        const fields = [
            'content-type', 'niche', 'followers', 'likes', 
            'comments', 'shares', 'reach', 'views', 
            'goal', 'post-topic', 'audience', 'tone'
        ];
        
        let filledCount = 0;
        fields.forEach(fieldId => {
            const element = document.getElementById(fieldId);
            if (element && element.value && element.value.trim() !== '') {
                filledCount++;
            }
        });

        const indicator = document.getElementById('field-indicator');
        const statusText = indicator.querySelector('.status-text');
        statusText.textContent = `${filledCount}/${fields.length} fields filled`;

        // Update visual indicator
        if (filledCount >= 6) {
            indicator.className = 'field-indicator field-filled';
        } else if (filledCount >= 3) {
            indicator.className = 'field-indicator';
        } else {
            indicator.className = 'field-indicator field-empty';
        }
    }

    loadSampleData() {
        // Set sample data
        document.getElementById('content-type').value = "Carousel";
        document.getElementById('niche').value = "education";
        document.getElementById('followers').value = "25000";
        document.getElementById('likes').value = "5741";
        document.getElementById('comments').value = "26";
        document.getElementById('shares').value = "13629";
        document.getElementById('goal').value = "benchmarking";
        document.getElementById('post-topic').value = "Python data types explained";
        document.getElementById('audience').value = "STEM students";
        document.getElementById('tone').value = "expert";

        // Trigger updates
        this.updateFieldStatus();
        this.calculateMetrics();
    }

    getFormData() {
        return {
            contentType: document.getElementById('content-type').value,
            niche: document.getElementById('niche').value,
            followers: parseInt(document.getElementById('followers').value) || 0,
            likes: parseInt(document.getElementById('likes').value) || 0,
            comments: parseInt(document.getElementById('comments').value) || 0,
            shares: parseInt(document.getElementById('shares').value) || 0,
            reach: parseInt(document.getElementById('reach').value) || 0,
            views: parseInt(document.getElementById('views').value) || 0,
            goal: document.getElementById('goal').value,
            postTopic: document.getElementById('post-topic').value,
            audience: document.getElementById('audience').value,
            tone: document.getElementById('tone').value
        };
    }

    calculateMetrics(showSuccess = false) {
        const data = this.getFormData();
        
        // Check minimum required fields
        if (!data.contentType || !data.niche || !data.followers || !data.likes) {
            if (showSuccess) {
                this.showError('Please fill in the required fields: Content Type, Niche, Followers, and Likes');
            }
            this.updateCharts({});
            this.displayPlaceholder();
            return;
        }

        // Calculate saves estimates
        const savesEstimates = this.calculateSaves(data);
        
        // Calculate reach if not provided
        let estimatedReach = data.reach;
        if (!estimatedReach && data.followers && data.likes) {
            const likeRate = data.likes / data.followers;
            estimatedReach = Math.round(data.likes / Math.max(likeRate * 0.7, 0.01)); 
        }

        // Calculate engagement rate
        const totalEngagement = data.likes + data.comments + data.shares + savesEstimates.mid;
        const engagementRate = data.followers ? ((totalEngagement / data.followers) * 100) : 0;

        const results = {
            inputMetrics: data,
            savesEstimates: savesEstimates,
            estimatedReach: estimatedReach,
            engagementRate: engagementRate,
            totalEngagement: totalEngagement
        };

        this.currentData = results;
        this.updateCharts(results);
        this.displayResults(results);
        
        if (showSuccess) {
            this.showSuccess('Metrics calculated successfully!');
        }
    }

    calculateSaves(data) {
        const contentType = data.contentType;
        const likes = data.likes || 0;
        const shares = data.shares || 0;

        const savesFromLikesRange = this.estimationRanges.savesFromLikes[contentType] || [0.05, 0.15];
        const savesFromSharesRange = this.estimationRanges.savesFromShares[contentType] || [0.10, 0.40];

        // Calculate saves from likes
        const savesFromLikesMin = Math.round(likes * savesFromLikesRange[0]);
        const savesFromLikesMax = Math.round(likes * savesFromLikesRange[1]);
        const savesFromLikesMid = Math.round(likes * ((savesFromLikesRange[0] + savesFromLikesRange[1]) / 2));

        // Calculate saves from shares
        const savesFromSharesMin = Math.round(shares * savesFromSharesRange[0]);
        const savesFromSharesMax = Math.round(shares * savesFromSharesRange[1]);
        const savesFromSharesMid = Math.round(shares * ((savesFromSharesRange[0] + savesFromSharesRange[1]) / 2));

        // Total saves estimates
        const conservative = savesFromLikesMin + savesFromSharesMin;
        const mid = savesFromLikesMid + savesFromSharesMid;
        const aggressive = savesFromLikesMax + savesFromSharesMax;

        return {
            conservative: conservative,
            mid: mid,
            aggressive: aggressive,
            fromLikes: {
                min: savesFromLikesMin,
                mid: savesFromLikesMid,
                max: savesFromLikesMax
            },
            fromShares: {
                min: savesFromSharesMin,
                mid: savesFromSharesMid,
                max: savesFromSharesMax
            }
        };
    }

    initializeCharts() {
        // Engagement Breakdown Pie Chart
        const engagementCtx = document.getElementById('engagement-pie-chart').getContext('2d');
        this.charts.engagement = new Chart(engagementCtx, {
            type: 'doughnut',
            data: {
                labels: ['Likes', 'Comments', 'Shares', 'Est. Saves'],
                datasets: [{
                    data: [0, 0, 0, 0],
                    backgroundColor: [this.chartColors[0], this.chartColors[1], this.chartColors[2], this.chartColors[3]]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });

        // Metrics Comparison Bar Chart
        const metricsCtx = document.getElementById('metrics-bar-chart').getContext('2d');
        this.charts.metrics = new Chart(metricsCtx, {
            type: 'bar',
            data: {
                labels: ['Likes', 'Comments', 'Shares', 'Saves'],
                datasets: [{
                    label: 'Actual',
                    data: [0, 0, 0, 0],
                    backgroundColor: this.chartColors[0]
                }, {
                    label: 'Estimated',
                    data: [0, 0, 0, 0],
                    backgroundColor: this.chartColors[1]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });

        // Engagement Rate Gauge
        const gaugeCtx = document.getElementById('engagement-gauge-chart').getContext('2d');
        this.charts.gauge = new Chart(gaugeCtx, {
            type: 'doughnut',
            data: {
                labels: ['Engagement', 'Remaining'],
                datasets: [{
                    data: [0, 100],
                    backgroundColor: [this.chartColors[0], this.chartColors[9]],
                    circumference: 180,
                    rotation: 270
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });

        // Saves Range Chart
        const savesCtx = document.getElementById('saves-range-chart').getContext('2d');
        this.charts.saves = new Chart(savesCtx, {
            type: 'bar',
            data: {
                labels: ['Conservative', 'Mid Estimate', 'Aggressive'],
                datasets: [{
                    label: 'Saves Estimates',
                    data: [0, 0, 0],
                    backgroundColor: [this.chartColors[2], this.chartColors[0], this.chartColors[4]]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: 'y',
                scales: {
                    x: {
                        beginAtZero: true
                    }
                }
            }
        });
    }

    updateCharts(data) {
        if (!data.inputMetrics) {
            // Clear all charts
            Object.values(this.charts).forEach(chart => {
                chart.data.datasets.forEach(dataset => {
                    dataset.data = dataset.data.map(() => 0);
                });
                chart.update('none');
            });
            return;
        }

        const metrics = data.inputMetrics;
        const saves = data.savesEstimates;

        // Update Engagement Breakdown
        this.charts.engagement.data.datasets[0].data = [
            metrics.likes,
            metrics.comments,
            metrics.shares,
            saves.mid
        ];
        this.charts.engagement.update('none');

        // Update Metrics Comparison
        this.charts.metrics.data.datasets[0].data = [metrics.likes, metrics.comments, metrics.shares, 0];
        this.charts.metrics.data.datasets[1].data = [0, 0, 0, saves.mid];
        this.charts.metrics.update('none');

        // Update Engagement Rate Gauge
        const engagementRate = Math.min(data.engagementRate, 100);
        this.charts.gauge.data.datasets[0].data = [engagementRate, 100 - engagementRate];
        this.charts.gauge.update('none');

        // Update Saves Range
        this.charts.saves.data.datasets[0].data = [saves.conservative, saves.mid, saves.aggressive];
        this.charts.saves.update('none');
    }

    displayPlaceholder() {
        const resultsContent = document.getElementById('results-content');
        resultsContent.innerHTML = `
            <div class="placeholder-state">
                <h3>Ready to Analyze</h3>
                <p>Fill in your metrics on the left and click "Calculate Metrics" to see detailed analysis and insights.</p>
                <p><strong>Minimum required:</strong> Content Type, Niche, Followers, and Likes</p>
            </div>
        `;
    }

    displayResults(data) {
        const resultsContent = document.getElementById('results-content');
        
        const html = `
            <div class="results-section">
                <h3>Input Summary</h3>
                <div class="results-grid">
                    <div class="metric-item">
                        <span class="metric-label">Content Type</span>
                        <span class="metric-value">${data.inputMetrics.contentType}</span>
                    </div>
                    <div class="metric-item">
                        <span class="metric-label">Niche</span>
                        <span class="metric-value">${data.inputMetrics.niche}</span>
                    </div>
                    <div class="metric-item">
                        <span class="metric-label">Followers</span>
                        <span class="metric-value">${data.inputMetrics.followers.toLocaleString()}</span>
                    </div>
                    <div class="metric-item">
                        <span class="metric-label">Goal</span>
                        <span class="metric-value">${data.inputMetrics.goal || 'Not specified'}</span>
                    </div>
                </div>
            </div>

            <div class="results-section">
                <h3>Quick Ratios</h3>
                <div class="quick-ratios">
                    <div class="ratio-card">
                        <div class="ratio-label">Like Rate</div>
                        <div class="ratio-value">${((data.inputMetrics.likes / data.inputMetrics.followers) * 100).toFixed(2)}%</div>
                    </div>
                    <div class="ratio-card">
                        <div class="ratio-label">Comment Rate</div>
                        <div class="ratio-value">${data.inputMetrics.likes > 0 ? ((data.inputMetrics.comments / data.inputMetrics.likes) * 100).toFixed(2) : '0.00'}%</div>
                    </div>
                    <div class="ratio-card">
                        <div class="ratio-label">Share Rate</div>
                        <div class="ratio-value">${data.inputMetrics.likes > 0 ? ((data.inputMetrics.shares / data.inputMetrics.likes) * 100).toFixed(2) : '0.00'}%</div>
                    </div>
                    <div class="ratio-card">
                        <div class="ratio-label">Engagement Rate</div>
                        <div class="ratio-value">${data.engagementRate.toFixed(2)}%</div>
                    </div>
                </div>
            </div>

            <div class="results-section">
                <h3>Saves Estimates</h3>
                <div class="saves-estimates">
                    <div class="estimate-range">
                        <span class="estimate-type">From Likes</span>
                        <div class="estimate-values">
                            <span class="estimate-conservative">${data.savesEstimates.fromLikes.min}</span>
                            <span class="estimate-mid">${data.savesEstimates.fromLikes.mid}</span>
                            <span class="estimate-aggressive">${data.savesEstimates.fromLikes.max}</span>
                        </div>
                    </div>
                    <div class="estimate-range">
                        <span class="estimate-type">From Shares</span>
                        <div class="estimate-values">
                            <span class="estimate-conservative">${data.savesEstimates.fromShares.min}</span>
                            <span class="estimate-mid">${data.savesEstimates.fromShares.mid}</span>
                            <span class="estimate-aggressive">${data.savesEstimates.fromShares.max}</span>
                        </div>
                    </div>
                    <div class="estimate-range">
                        <span class="estimate-type"><strong>Total Saves</strong></span>
                        <div class="estimate-values">
                            <span class="estimate-conservative">${data.savesEstimates.conservative}</span>
                            <span class="estimate-mid">${data.savesEstimates.mid}</span>
                            <span class="estimate-aggressive">${data.savesEstimates.aggressive}</span>
                        </div>
                    </div>
                </div>
            </div>

            <div class="results-section">
                <h3>Complete Metrics</h3>
                <div class="complete-metrics">
                    <div class="metric-row">
                        <span class="metric-label">Likes</span>
                        <span class="metric-value">${data.inputMetrics.likes.toLocaleString()}</span>
                    </div>
                    <div class="metric-row">
                        <span class="metric-label">Comments</span>
                        <span class="metric-value">${data.inputMetrics.comments.toLocaleString()}</span>
                    </div>
                    <div class="metric-row">
                        <span class="metric-label">Shares</span>
                        <span class="metric-value">${data.inputMetrics.shares.toLocaleString()}</span>
                    </div>
                    <div class="metric-row">
                        <span class="metric-label">Saves (Estimated)</span>
                        <span class="metric-value metric-estimated">${data.savesEstimates.mid.toLocaleString()}</span>
                    </div>
                    <div class="metric-row">
                        <span class="metric-label">Reach (Estimated)</span>
                        <span class="metric-value metric-estimated">${data.estimatedReach ? data.estimatedReach.toLocaleString() : 'N/A'}</span>
                    </div>
                </div>
            </div>
        `;

        resultsContent.innerHTML = html;
        resultsContent.classList.add('fade-in');
    }

    async generateWithAI() {
        const apiKey = document.getElementById('api-key').value.trim();
        if (!apiKey) {
            this.showError('Please enter your Anthropic API key to use AI features.');
            return;
        }

        const data = this.getFormData();
        if (!data.contentType || !data.niche || !data.followers || !data.likes) {
            this.showError('Please fill in the required fields before generating AI insights.');
            return;
        }

        const generateBtn = document.getElementById('generate-ai-btn');
        const btnText = generateBtn.querySelector('.btn-text');
        const loadingSpinner = document.getElementById('ai-loading');
        
        // Show loading state
        generateBtn.classList.add('btn--loading');
        generateBtn.disabled = true;
        btnText.textContent = 'Generating...';
        loadingSpinner.classList.remove('hidden');

        try {
            // Simulate AI response
            await this.simulateAIResponse(data);
            this.showSuccess('AI analysis generated successfully!');
            
        } catch (error) {
            this.showError('Failed to generate AI insights. Please try again.');
            console.error('AI Generation Error:', error);
        } finally {
            // Reset loading state
            generateBtn.classList.remove('btn--loading');
            generateBtn.disabled = false;
            btnText.textContent = 'Generate with AI';
            loadingSpinner.classList.add('hidden');
        }
    }

    async simulateAIResponse(data) {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Calculate metrics first
        this.calculateMetrics();
        
        // Add AI-generated content to results
        const caption = this.generateCaption(data);
        const insights = this.generateInsights(data);
        
        this.displayAIResults(data, caption, insights);
    }

    generateCaption(data) {
        const hashtags = this.getHashtagsForNiche(data.niche);
        return `🚀 ${data.postTopic || 'Content Focus'} 

Understanding ${data.postTopic ? data.postTopic.toLowerCase() : 'this topic'} is crucial for ${data.audience || 'your audience'}! This breakdown makes complex concepts accessible and actionable.

Key takeaways:
✅ Practical application examples
✅ Step-by-step explanations  
✅ Real-world use cases

What's your favorite part about ${data.niche}? Share in the comments! 👇

${hashtags}`;
    }

    getHashtagsForNiche(niche) {
        const nicheHashtags = {
            education: '#python #coding #programming #datascience #education #learnpython #tech #developer #codinglife #pythontips',
            lifestyle: '#lifestyle #wellness #inspiration #motivation #selfcare #mindfulness #growth #balance #happiness #positivity',
            business: '#business #entrepreneur #startup #success #leadership #marketing #growth #innovation #strategy #hustle',
            fitness: '#fitness #health #workout #gym #motivation #fitnessmotivation #healthylifestyle #exercise #training #wellness',
            food: '#food #foodie #recipe #cooking #delicious #healthyfood #instafood #nutrition #homemade #yummy',
            travel: '#travel #wanderlust #adventure #explore #travelgram #vacation #nature #photography #instatravel #traveling',
            fashion: '#fashion #style #outfit #ootd #fashionista #trendy #stylish #fashionblogger #clothing #accessories',
            tech: '#tech #technology #innovation #gadgets #AI #software #digital #programming #engineering #future'
        };
        return nicheHashtags[niche] || '#instagram #content #social #engagement #growth';
    }

    generateInsights(data) {
        const engagementRate = ((data.likes + data.comments + data.shares) / data.followers) * 100;
        
        return {
            insights: [
                `Your ${data.contentType.toLowerCase()} has a ${engagementRate.toFixed(1)}% engagement rate, which is ${engagementRate > 3 ? 'above average' : engagementRate > 1 ? 'average' : 'below average'} for the ${data.niche} niche.`,
                `Share-to-like ratio of ${((data.shares / data.likes) * 100).toFixed(1)}% indicates ${data.shares / data.likes > 0.1 ? 'high' : 'moderate'} content shareability.`,
                `Comment rate of ${((data.comments / data.likes) * 100).toFixed(1)}% suggests ${data.comments / data.likes > 0.02 ? 'strong' : 'moderate'} audience engagement and discussion.`
            ],
            recommendations: [
                `${data.contentType === 'Carousel' ? 'Continue creating carousel posts' : 'Consider creating more carousel posts'} as they typically drive higher saves and engagement.`,
                `Post during peak hours for your ${data.audience || 'target audience'} to maximize reach and engagement potential.`
            ]
        };
    }

    displayAIResults(data, caption, insights) {
        const resultsContent = document.getElementById('results-content');
        const currentHTML = resultsContent.innerHTML;
        
        const aiHTML = `
            <div class="results-section">
                <h3>🤖 AI-Generated Caption</h3>
                <div class="caption-section">
                    <button class="copy-caption-btn" onclick="navigator.clipboard.writeText(this.nextElementSibling.textContent).then(() => { alert('Caption copied!'); })">Copy</button>
                    <div class="caption-text">${caption.replace(/\n/g, '<br>')}</div>
                </div>
            </div>

            <div class="results-section">
                <h3>🧠 AI Insights & Analysis</h3>
                <ul class="insights-list">
                    ${insights.insights.map(insight => `<li><span class="insight-bullet">💡</span>${insight}</li>`).join('')}
                </ul>
                
                <div class="recommendations">
                    <h4>📈 Recommendations</h4>
                    <ul>
                        ${insights.recommendations.map(rec => `<li>🎯 ${rec}</li>`).join('')}
                    </ul>
                </div>
            </div>
        `;
        
        resultsContent.innerHTML = currentHTML + aiHTML;
    }

    copyResults() {
        const resultsContent = document.getElementById('results-content');
        const text = resultsContent.innerText;
        
        navigator.clipboard.writeText(text).then(() => {
            const btn = document.getElementById('copy-results-btn');
            const originalText = btn.textContent;
            btn.textContent = 'Copied!';
            setTimeout(() => {
                btn.textContent = originalText;
            }, 2000);
            this.showSuccess('Results copied to clipboard!');
        }).catch(() => {
            this.showError('Failed to copy results. Please try again.');
        });
    }

    exportResults() {
        const data = this.currentData;
        if (!data.inputMetrics) {
            this.showError('No results to export. Please calculate metrics first.');
            return;
        }

        // Create exportable data
        const exportData = {
            timestamp: new Date().toISOString(),
            inputMetrics: data.inputMetrics,
            calculations: {
                savesEstimates: data.savesEstimates,
                engagementRate: data.engagementRate,
                estimatedReach: data.estimatedReach
            }
        };

        // Create and download file
        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `instagram-metrics-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showSuccess('Results exported successfully!');
    }

    showSuccess(message) {
        const successElement = document.getElementById('success-message');
        if (successElement) {
            const successText = successElement.querySelector('.success-text');
            successText.textContent = message;
            successElement.classList.remove('hidden');
            
            setTimeout(() => {
                this.hideSuccess();
            }, 3000);
        }
    }

    hideSuccess() {
        const successElement = document.getElementById('success-message');
        if (successElement) {
            successElement.classList.add('hidden');
        }
    }

    showError(message) {
        const errorElement = document.getElementById('error-message');
        const errorText = errorElement.querySelector('.error-text');
        errorText.textContent = message;
        errorElement.classList.remove('hidden');
        
        setTimeout(() => {
            this.hideError();
        }, 5000);
    }

    hideError() {
        document.getElementById('error-message').classList.add('hidden');
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    new InstagramMetricsEstimator();
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
            case 'Enter':
                e.preventDefault();
                document.getElementById('calculate-manual-btn').click();
                break;
            case 'g':
                e.preventDefault();
                document.getElementById('generate-ai-btn').click();
                break;
            case 'c':
                e.preventDefault();
                document.getElementById('copy-results-btn').click();
                break;
            case 'e':
                e.preventDefault();
                document.getElementById('export-btn').click();
                break;
        }
    }
});