
import { useEffect, useState } from 'react'
import './App.css'

const initialCriteria = [
  { id: 1, name: '', weight: 50 },
  { id: 2, name: '', weight: 50 },
]

function App() {
  const [decisions, setDecisions] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('decideit-decisions')) || []
    } catch {
      return []
    }
  })

  const [step, setStep] = useState('dashboard')
  const [title, setTitle] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [criteria, setCriteria] = useState(initialCriteria)
  const [currentDecision, setCurrentDecision] = useState(null)

  useEffect(() => {
    localStorage.setItem('decideit-decisions', JSON.stringify(decisions))
  }, [decisions])

  const startDecision = () => {
    if (!title.trim()) return
    setOptions(['', ''])
    setCriteria(initialCriteria)
    setStep('options')
  }

  const updateOption = (index, value) => {
    const updated = [...options]
    updated[index] = value
    setOptions(updated)
  }

  const updateCriterion = (id, field, value) => {
    setCriteria(criteria.map(item =>
      item.id === id ? { ...item, [field]: value } : item
    ))
  }

  const totalWeight = criteria.reduce(
    (total, item) => total + Number(item.weight || 0), 0
  )

  const saveDecision = () => {
    const validOptions = options.filter(item => item.trim())
    const validCriteria = criteria.filter(item => item.name.trim())

    if (validOptions.length < 2 || validOptions.length > 4) return
    if (validCriteria.length < 2 || validCriteria.length > 6) return
    if (totalWeight !== 100) return

    setCurrentDecision({
      id: Date.now(),
      title: title.trim(),
      options: validOptions,
      criteria: validCriteria.map(item => ({
        ...item,
        weight: Number(item.weight),
      })),
      ratings: {},
      createdAt: new Date().toLocaleDateString(),
    })

    setStep('ratings')
  }

  const updateRating = (optionIndex, criterionId, rating) => {
    setCurrentDecision(previous => ({
      ...previous,
      ratings: {
        ...previous.ratings,
        [`${optionIndex}-${criterionId}`]: Number(rating),
      },
    }))
  }

  const calculateResults = () => {
  const allRated = currentDecision.options.every((_, optionIndex) =>
    currentDecision.criteria.every(criterion =>
      Number(currentDecision.ratings[`${optionIndex}-${criterion.id}`]) >= 1
    )
  )

  if (!allRated) {
    alert('Please rate every option against every criterion before calculating results.')
    return
  }

  setDecisions(previous => [
    currentDecision,
    ...previous.filter(item => item.id !== currentDecision.id),
  ])

  setStep('results')
}

  const getScore = (decision, optionIndex) => {
    return decision.criteria.reduce((total, criterion) => {
      const rating =
        decision.ratings[`${optionIndex}-${criterion.id}`] || 0

      return total + rating * criterion.weight / 100
    }, 0)
  }

  const getRankings = decision => {
    return decision.options
      .map((option, index) => ({
        option,
        index,
        score: getScore(decision, index),
      }))
      .sort((a, b) => b.score - a.score)
  }

  const openDecision = decision => {
    setCurrentDecision(decision)
    setStep('results')
  }

  const updateDecisionWeight = (id, value) => {
  const selectedWeight = Math.max(0, Math.min(100, Number(value)))

  setCurrentDecision(previous => {
    const otherCriteria = previous.criteria.filter(
      criterion => criterion.id !== id
    )

    const oldOtherTotal = otherCriteria.reduce(
      (sum, criterion) => sum + Number(criterion.weight || 0),
      0
    )

    let remainingWeight = 100 - selectedWeight

    const updatedCriteria = previous.criteria.map(criterion => {
      if (criterion.id === id) {
        return { ...criterion, weight: selectedWeight }
      }

      const isLast = criterion.id === otherCriteria[otherCriteria.length - 1]?.id

      const newWeight = isLast
        ? remainingWeight
        : oldOtherTotal > 0
          ? Math.round(
              (Number(criterion.weight || 0) / oldOtherTotal) *
              (100 - selectedWeight)
            )
          : Math.floor(remainingWeight / otherCriteria.length)

      remainingWeight -= newWeight

      return { ...criterion, weight: newWeight }
    })


    return {
      ...previous,
      criteria: updatedCriteria,
    }
    
  })
}
const saveUpdatedWeights = () => {
  if (!currentDecision) return

  const totalWeight = currentDecision.criteria.reduce(
    (sum, criterion) => sum + Number(criterion.weight || 0),
    0
  )

  if (totalWeight !== 100) {
    alert('Your total weight must equal 100%.')
    return
  }

  setDecisions(previous => [
    currentDecision,
    ...previous.filter(item => item.id !== currentDecision.id),
  ])

  alert('Your new priorities have been saved.')
}

  const deleteDecision = id => {
    setDecisions(previous => previous.filter(item => item.id !== id))
  }

  const reset = () => {
    setTitle('')
    setOptions(['', ''])
    setCriteria(initialCriteria)
    setCurrentDecision(null)
    setStep('dashboard')
  }

  const rankings = currentDecision ? getRankings(currentDecision) : []
  const tied = rankings.length > 1 &&
    Math.abs(rankings[0].score - rankings[1].score) < 0.001

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">
          <span className="logo-icon">D</span>
          <span>DecideIt</span>
        </div>

        <nav>
          <p className="nav-label">WORKSPACE</p>
          <button className="nav-link active" onClick={reset}>Dashboard</button>
          <button className="nav-link" onClick={() => {
            setTitle('')
            setStep('title')
          }}>New Decision</button>
          <button className="nav-link" onClick={() => setStep('history')}>
            Decision History
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-avatar">P</div>
          <div>
            <strong>Personal Workspace</strong>
            <p>Your decisions, your priorities.</p>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <span>Workspace / {step}</span>
          <div className="status"><span /> Decision clarity starts here</div>
        </header>

        {step === 'dashboard' && (
          <>
            <section className="welcome-section">
              <div>
                <p className="eyebrow">YOUR DECISION SPACE</p>
                <h1>Think clearly.<br /><span>Choose confidently.</span></h1>
                <p className="welcome-description">
                  Compare your options, understand your priorities
                  and make decisions with greater clarity.
                </p>
                <button className="primary-button" onClick={() => setStep('title')}>
                  + Create a decision
                </button>
              </div>

              <div className="visual-card">
                <div className="visual-orbit orbit-one" />
                <div className="visual-orbit orbit-two" />
                <div className="visual-center">D</div>
                <span className="floating-label label-one">Your priorities</span>
                <span className="floating-label label-two">Your choices</span>
                <span className="floating-label label-three">Your decision</span>
              </div>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <span>Total decisions</span>
                <strong>{decisions.length}</strong>
                <small>All your comparisons</small>
              </div>
              <div className="stat-card">
                <span>Decisions completed</span>
                <strong>{decisions.length}</strong>
                <small>Ready for review</small>
              </div>
              <div className="stat-card">
                <span>Active decisions</span>
                <strong>0</strong>
                <small>Still being evaluated</small>
              </div>
            </section>

            <section className="recent-section">
              <div className="section-heading">
                <div>
                  <h2>Recent decisions</h2>
                  <p>Your latest comparisons will appear here.</p>
                </div>
                <button className="text-button" onClick={() => setStep('history')}>
                  View history →
                </button>
              </div>

              {decisions.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">✦</div>
                  <h3>Your decision journey starts here</h3>
                  <p>You haven't created any decisions yet.</p>
                  <button className="secondary-button" onClick={() => setStep('title')}>
                    Create your first decision
                  </button>
                </div>
              ) : (
                decisions.slice(0, 3).map(decision => (
                  <div className="stat-card" key={decision.id}>
                    <h3>{decision.title}</h3>
                    <p>{decision.options.length} options compared</p>
                    <button className="text-button" onClick={() => openDecision(decision)}>
                      View results
                    </button>
                  </div>
                ))
              )}
            </section>
          </>
        )}

        {step === 'title' && (
          <section className="recent-section">
            <h2>Create a decision</h2>
            <p>What are you trying to decide?</p>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Which programming course should I take?"
            />
            <div className="form-actions">
              <button onClick={reset}>Cancel</button>
              <button onClick={startDecision}>Continue</button>
            </div>
          </section>
        )}

        {step === 'options' && (
          <section className="recent-section">
            <h2>Add your options</h2>
            <p>{title}</p>

            {options.map((option, index) => (
              <input
                key={index}
                value={option}
                placeholder={`Option ${index + 1}`}
                onChange={e => updateOption(index, e.target.value)}
              />
            ))}

            {options.length < 4 && (
              <button onClick={() => setOptions([...options, ''])}>
                + Add option
              </button>
            )}

            {options.length > 2 && (
              <button onClick={() => setOptions(options.slice(0, -1))}>
                Remove last option
              </button>
            )}

            <div className="form-actions">
              <button onClick={() => setStep('title')}>Back</button>
              <button
                onClick={() => {
                  if (options.every(item => item.trim())) setStep('criteria')
                }}
              >
                Continue
              </button>
            </div>
          </section>
        )}

        {step === 'criteria' && (
          <section className="recent-section">
            <h2>Set your criteria</h2>
            <p>Choose what matters and assign weights totalling 100%.</p>

            {criteria.map(item => (
              <div className="criterion-row" key={item.id}>
                <input
                  value={item.name}
                  placeholder="e.g. Cost"
                  onChange={e => updateCriterion(item.id, 'name', e.target.value)}
                />
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={item.weight}
                  onChange={e => updateCriterion(item.id, 'weight', e.target.value)}
                />
                <span>%</span>
                {criteria.length > 2 && (
                  <button onClick={() => setCriteria(criteria.filter(c => c.id !== item.id))}>
                    Remove
                  </button>
                )}
              </div>
            ))}

            {criteria.length < 6 && (
              <button onClick={() => setCriteria([
                ...criteria,
                { id: Date.now(), name: '', weight: 0 },
              ])}>
                + Add criterion
              </button>
            )}

            <p><strong>Total weight: {totalWeight}%</strong></p>

            <div className="form-actions">
              <button onClick={() => setStep('options')}>Back</button>
              <button
                disabled={totalWeight !== 100 || criteria.some(item => !item.name.trim())}
                onClick={saveDecision}
              >
                Continue to ratings
              </button>
            </div>
          </section>
        )}

        {step === 'ratings' && currentDecision && (
          <section className="recent-section">
            <h2>Rate your options</h2>
            <p>Rate each option from 1 to 10. Higher is better.</p>

            {currentDecision.options.map((option, optionIndex) => (
              <div className="stat-card" key={optionIndex}>
                <h3>{option}</h3>
                {currentDecision.criteria.map(criterion => (
                  <div className="criterion-row" key={criterion.id}>
                    <label>{criterion.name} ({criterion.weight}%)</label>
                    <select
                      value={currentDecision.ratings[`${optionIndex}-${criterion.id}`] || ''}
                      onChange={e => updateRating(optionIndex, criterion.id, e.target.value)}
                    >
                      <option value="">Choose rating</option>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(number => (
                        <option key={number} value={number}>{number}/10</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            ))}

            <div className="form-actions">
              <button onClick={() => setStep('criteria')}>Back</button>
              <button onClick={calculateResults}>Calculate results</button>
            </div>
          </section>
        )}

        {step === 'results' && currentDecision && (
          <section className="recent-section">
            <h2>Decision results</h2>
            <p>{currentDecision.title}</p>

            <div className="stat-card">
              <p>{tied ? 'Your top options are tied' : 'Highest-scoring option'}</p>
              <h2>{tied ? 'No clear winner yet' : rankings[0].option}</h2>
              <strong>{rankings[0].score.toFixed(2)} / 10</strong>
            </div>

            <h3>Decision DNA</h3>
            <p>Adjust what matters most. Your rankings update instantly.</p>

            {currentDecision.criteria.map(criterion => (
              <div className="criterion-row" key={criterion.id}>
                <label>{criterion.name}: {criterion.weight}%</label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={criterion.weight}
                  onChange={e => updateDecisionWeight(criterion.id, e.target.value)}
                />
              </div>
            ))}

            <p>
              Total weight: {currentDecision.criteria.reduce(
                (sum, item) => sum + item.weight, 0
              )}%
            </p>

            <button
              className="primary-button"
              disabled={currentDecision.criteria.reduce(
                (sum, item) => sum + item.weight, 0
              ) !== 100}
              onClick={saveUpdatedWeights}
            >
              Save new priorities
            </button>

            <h3>Updated rankings</h3>

            {getRankings(currentDecision).map((item, index) => (
              <div className="stat-card" key={item.index}>
                <h3>{index + 1}. {item.option}</h3>
                <strong>{item.score.toFixed(2)} / 10</strong>
              </div>
            ))}

            <button className="secondary-button" onClick={reset}>
              Back to dashboard
            </button>
          </section>
        )}

        {step === 'history' && (
          <section className="recent-section">
            <h2>Decision history</h2>

            {decisions.length === 0 ? (
              <p>No saved decisions yet.</p>
            ) : decisions.map(decision => (
              <div className="stat-card" key={decision.id}>
                <h3>{decision.title}</h3>
                <p>{decision.createdAt}</p>
                <button onClick={() => openDecision(decision)}>View results</button>
                <button onClick={() => deleteDecision(decision.id)}>Delete</button>
              </div>
            ))}

            <button className="secondary-button" onClick={reset}>
              Back to dashboard
            </button>
          </section>
        )}

        <footer>DecideIt · Make choices with clarity.</footer>
      </main>
    </div>
  )
}

export default App
