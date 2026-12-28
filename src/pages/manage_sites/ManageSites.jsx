import Skeleton, { SkeletonRows } from '../../components/Skeleton'
import React, { useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Addbutton from '../../components/addbutton/Addbutton'
import SearchBar from '../../components/SearchBar/SearchBar'
import Listitem from '../../components/listitem/Listitem'
import AddSiteModal from '../../components/AddSiteModal/AddSiteModal'
import { DELETE_SITE, GET_AVAILABLE_SITES } from '../../serverRequests/ServerRequests'
import { CookieContext } from '../../Contexts/CookieContext'
import { useNavigate } from 'react-router-dom'
import { rememberPreferredSite } from '../dashboard/sitePreference'

export default function ManageSites() {
  const [sitelist, setSitelist] = useState([])
  const [filteredList, setFilteredList] = useState([])
  const [loading, setLoading] = useState(true)
  const [maxSites, setMaxSites] = useState(1)
  const [isLimitReached, setIsLimitReached] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [siteToEdit, setSiteToEdit] = useState(null)
  const { getCookie, setCookie, removeCookie } = useContext(CookieContext)
  const navigate = useNavigate()

  const loadSites = () => {
    let login_key = getCookie("login_key") || 'adminpassword'
    setLoading(true)
    GET_AVAILABLE_SITES(login_key)
      .then((res) => {
        const data = res?.data || []
        const max = res?.max_sites ?? res?.limits?.sites ?? null
        setSitelist(data)
        setFilteredList(data)
        setMaxSites(max)
        setIsLimitReached(Boolean(res?.limit_reached ?? (max != null && data.length >= max)))
        setLoading(false)
      })
      .catch((err) => {
        console.error(err)
        setSitelist([])
        setFilteredList([])
        setLoading(false)
      })
  }

  const deleteSite = (id) => {
    if (!window.confirm("Are you sure you want to delete this site?")) return;
    let login_key = getCookie("login_key") || 'adminpassword'
    DELETE_SITE(login_key, id)
      .then(() => {
        setSitelist((prev) => prev.filter((s) => s._id !== id))
        setFilteredList((prev) => prev.filter((s) => s._id !== id))
        if (getCookie('site_id') === String(id)) {
          removeCookie('site_id')
          removeCookie('mirror_id')
          navigate('/setup')
        }
      })
      .catch((err) => {
        console.error("Error deleting site:", err)
      })
  }

  useEffect(() => {
    loadSites()
  }, [])

  return (
    <div className='space-y-6'>
      {/* Top Header */}
      <div className='bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4'>
        <div>
          <h2 className='text-xl font-bold text-slate-800 text-balance'>Manage Sites</h2>
          <p className='text-xs text-slate-500 mt-1 text-pretty'>
            Organize mirror screens and media distributions by location or branch
          </p>
        </div>
        <Addbutton
          label='Add New Site'
          goto='/addsite'
          disabled={loading || isLimitReached}
          disabledTooltip={loading ? "Checking plan…" : `Plan limit reached (${sitelist.length}/${maxSites} sites). Upgrade your plan to add more sites.`}
          className='w-full sm:w-auto justify-center'
        />
      </div>

      {isLimitReached && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center justify-between text-xs text-amber-900 gap-3">
          <span><b>Plan limit reached:</b> Your current plan allows up to {maxSites} site{maxSites > 1 ? 's' : ''}. Upgrade to add more locations.</span>
          <Link to="/pricing" className="font-bold underline hover:text-amber-950 shrink-0">Upgrade Plan →</Link>
        </div>
      )}

      {/* Search & Stats Filter */}
      <div className='flex items-stretch sm:items-center justify-between gap-4 flex-col sm:flex-row'>
        <SearchBar data={sitelist} setSearch={setFilteredList} placeholder='Search sites by name or description...' />
        <span className='text-xs font-semibold text-slate-500 shrink-0 tabular-nums'>
          {loading ? <Skeleton width={112} /> : <>Showing {filteredList.length} of {sitelist.length} sites</>}
        </span>
      </div>

      {/* List */}
      <div>
        {loading ? <SkeletonRows /> : filteredList.length === 0 ? (
          <div className='p-12 bg-white rounded-2xl border border-dashed border-neutral-300 text-center flex flex-col items-center justify-center'>
            <div className='size-12 rounded-xl bg-neutral-100 text-black flex items-center justify-center mb-3'>
              <svg className='size-6' aria-hidden='true' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' d='M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4' />
              </svg>
            </div>
            <h4 className='text-sm font-bold text-black mb-1 text-balance'>No Sites Found</h4>
            <p className='text-xs text-neutral-500 max-w-sm mb-4 text-pretty'>
              {sitelist.length === 0 ? "You have not added any site yet." : "No site matches your search keyword."}
            </p>
            {sitelist.length === 0 && (
              <Addbutton
                label='Create Your First Site'
                goto='/addsite'
                disabled={loading || isLimitReached}
                disabledTooltip={loading ? "Checking plan…" : `Plan limit reached (${sitelist.length}/${maxSites} sites). Upgrade your plan to add more sites.`}
              />
            )}
          </div>
        ) : (
          <div className='bg-white rounded-2xl border border-neutral-200/90 shadow-2xs overflow-hidden'>
            {/* Google Drive Table Header */}
            <div className='flex items-center justify-between py-2.5 px-3 sm:px-4 border-b border-neutral-200/90 bg-neutral-50/70 text-[11px] font-bold text-neutral-500 uppercase select-none'>
              <div className='flex items-center gap-1.5 flex-1'>
                <span>Name</span>
                <svg className='size-3.5 text-neutral-400' aria-hidden='true' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                  <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' d='M19 9l-7 7-7-7' />
                </svg>
              </div>
              <div className='hidden md:block w-28'>
                <span>Owner</span>
              </div>
              <div className='hidden sm:block w-32'>
                <span>Category</span>
              </div>
              <div className='w-20 text-right'>
                <span>Actions</span>
              </div>
            </div>

            {/* Google Drive Table Rows */}
            <div className='divide-y divide-neutral-100'>
              {filteredList.map((data, key) => (
                <Listitem
                  key={data._id || key}
                  title={data.site_name}
                  onOpen={() => {
                    const id = String(data._id)
                    if (getCookie('site_id') !== id) removeCookie('mirror_id')
                    setCookie('site_id', id)
                    rememberPreferredSite(getCookie('username'), id)
                    navigate('/setup')
                  }}
                  description={data.site_description || "No description provided"}
                  owner="me"
                  dateModified="Site Location"
                  onEdit={() => {
                    setSiteToEdit(data)
                    setIsModalOpen(true)
                  }}
                  onDelete={() => deleteSite(data._id)}
                  badge='Location'
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Edit Location Modal */}
      <AddSiteModal
        isOpen={isModalOpen}
        siteToEdit={siteToEdit}
        onClose={() => {
          setIsModalOpen(false)
          setSiteToEdit(null)
        }}
        onSiteUpdated={() => {
          loadSites()
        }}
      />
    </div>
  )
}
