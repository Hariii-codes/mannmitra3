const express = require('express');
const router = express.Router();
const { authenticateAnonymous } = require('../middleware/auth');
const { Story, User } = require('../models');
const { AIService } = require('../services/aiService');

// GET /api/stories - Get paginated stories
router.get('/', async (req, res) => {
  try {
    const {
      limit = 20,
      offset = 0,
      emotionTag = 'all',
      sort = 'latest' // 'latest' | 'popular'
    } = req.query;

    let result;

    if (sort === 'popular') {
      // Popular stories (by likes and views)
      result = await Story.findAndCountAll({
        where: {
          isActive: true,
          isPublic: true,
          isDeleted: false,
          ...(emotionTag !== 'all' && { emotionTag })
        },
        include: [{
          model: User,
          as: 'author',
          attributes: ['displayName'],
          required: false
        }],
        order: [
          ['likeCount', 'DESC'],
          ['viewCount', 'DESC'],
          ['createdAt', 'DESC']
        ],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });
    } else {
      // Latest stories (default)
      result = await Story.findActiveStories(limit, offset, emotionTag === 'all' ? null : emotionTag);
    }

    res.status(200).json({
      success: true,
      data: {
        stories: result.rows,
        pagination: {
          total: result.count,
          page: Math.floor(offset / limit) + 1,
          totalPages: Math.ceil(result.count / limit),
          hasMore: offset + limit < result.count
        }
      }
    });
  } catch (error) {
    console.error('Error fetching stories:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching stories'
    });
  }
});

// GET /api/stories/my-stories - Get user's own stories
router.get('/my-stories', authenticateAnonymous, async (req, res) => {
  try {
    const user = req.user;
    const { limit = 10, offset = 0 } = req.query;

    const stories = await Story.findAndCountAll({
      where: {
        userId: user.id,
        isDeleted: false
      },
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.status(200).json({
      success: true,
      data: {
        stories: stories.rows,
        pagination: {
          total: stories.count,
          page: Math.floor(offset / limit) + 1,
          totalPages: Math.ceil(stories.count / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching user stories:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching your stories'
    });
  }
});

// GET /api/stories/:id - Get single story
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const story = await Story.findOne({
      where: {
        id,
        isActive: true,
        isPublic: true,
        isDeleted: false
      },
      include: [{
        model: User,
        as: 'author',
        attributes: ['displayName'],
        required: false
      }]
    });

    if (!story) {
      return res.status(404).json({
        success: false,
        message: 'Story not found'
      });
    }

    // Increment view count
    await story.incrementView();

    res.status(200).json({
      success: true,
      data: {
        story
      }
    });
  } catch (error) {
    console.error('Error fetching story:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching story'
    });
  }
});

// POST /api/stories - Create new story
router.post('/', authenticateAnonymous, async (req, res) => {
  try {
    const { title, body, emotionTag, isAnonymous = true } = req.body;
    const user = req.user;

    // Validation
    if (!title || !body) {
      return res.status(400).json({
        success: false,
        message: 'Title and body are required'
      });
    }

    if (title.length < 3 || title.length > 200) {
      return res.status(400).json({
        success: false,
        message: 'Title must be between 3 and 200 characters'
      });
    }

    if (body.length < 10 || body.length > 5000) {
      return res.status(400).json({
        success: false,
        message: 'Story must be between 10 and 5000 characters'
      });
    }

    let finalEmotionTag = emotionTag;

    // Use AI to generate emotion tag if not provided
    if (!finalEmotionTag) {
      try {
        const aiAnalysis = await AIService.analyzeEmotion(body);
        const emotionMapping = {
          'happy': 'hopeful',
          'sad': 'struggle',
          'anxious': 'challenge',
          'angry': 'challenge',
          'confused': 'reflection',
          'neutral': 'reflection',
          'excited': 'hopeful',
          'grateful': 'gratitude',
          'peaceful': 'peace',
          'proud': 'growth'
        };

        finalEmotionTag = emotionMapping[aiAnalysis.emotion] || 'reflection';
      } catch (error) {
        console.error('AI emotion analysis failed:', error);
        finalEmotionTag = 'reflection'; // Fallback
      }
    }

    const storyData = {
      userId: isAnonymous ? null : user.id,
      title: title.trim(),
      body: body.trim(),
      emotionTag: finalEmotionTag,
      isAnonymous,
      isPublic: true,
      metadata: {
        aiGeneratedTag: !emotionTag, // Track if AI generated the tag
        keywords: this.extractKeywords(body)
      }
    };

    const story = await Story.create(storyData);

    res.status(201).json({
      success: true,
      message: 'Story shared successfully',
      data: {
        story: {
          id: story.id,
          title: story.title,
          emotionTag: story.emotionTag,
          createdAt: story.createdAt,
          isAnonymous: story.isAnonymous,
          metadata: story.metadata
        }
      }
    });
  } catch (error) {
    console.error('Error creating story:', error);
    res.status(500).json({
      success: false,
      message: 'Server error sharing your story'
    });
  }
});

// POST /api/stories/:id/like - Like a story
router.post('/:id/like', async (req, res) => {
  try {
    const { id } = req.params;

    const story = await Story.findOne({
      where: {
        id,
        isActive: true,
        isPublic: true,
        isDeleted: false
      }
    });

    if (!story) {
      return res.status(404).json({
        success: false,
        message: 'Story not found'
      });
    }

    await story.incrementLike();

    res.status(200).json({
      success: true,
      message: 'Story liked',
      data: {
        likeCount: story.likeCount
      }
    });
  } catch (error) {
    console.error('Error liking story:', error);
    res.status(500).json({
      success: false,
      message: 'Server error liking story'
    });
  }
});

// DELETE /api/stories/:id - Delete story
router.delete('/:id', authenticateAnonymous, async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;

    const story = await Story.findOne({
      where: {
        id,
        userId: user.id, // Only allow users to delete their own stories
        isDeleted: false
      }
    });

    if (!story) {
      return res.status(404).json({
        success: false,
        message: 'Story not found or you don\'t have permission to delete it'
      });
    }

    await story.softDelete();

    res.status(200).json({
      success: true,
      message: 'Story deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting story:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting story'
    });
  }
});

// GET /api/stories/emotions/stats - Get emotion statistics
router.get('/emotions/stats', async (req, res) => {
  try {
    const stats = await Story.getEmotionStats();

    res.status(200).json({
      success: true,
      data: {
        emotionStats: stats,
        totalStories: stats.reduce((sum, stat) => sum + parseInt(stat.dataValues.count), 0)
      }
    });
  } catch (error) {
    console.error('Error fetching emotion stats:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching emotion statistics'
    });
  }
});

// Helper function to extract keywords
function extractKeywords(text) {
  // Simple keyword extraction - in production, use NLP library
  const words = text.toLowerCase().split(/\W+/);
  const stopWords = new Set(['the', 'is', 'at', 'which', 'on', 'and', 'a', 'an', 'as', 'are', 'was', 'were', 'been', 'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must', 'can', 'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'what', 'which', 'who', 'when', 'where', 'why', 'how', 'all', 'each', 'every', 'both', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'just', 'now', 'my', 'our', 'your', 'their', 'its']);

  return words
    .filter(word => word.length > 3 && !stopWords.has(word))
    .slice(0, 5); // Top 5 keywords
}

module.exports = router;