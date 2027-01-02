import { useState, type FormEvent } from 'react';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { InputField } from '@/components/forms/InputField';
import { useDoctors } from '@/hooks/useDoctors';
import { extractApiErrorMessage } from '@/utils/errors';

export function CreateDoctorModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => Promise<void> | void;
}) {
  const { createDoctor } = useDoctors();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [department, setDepartment] = useState('');
  const [experienceYears, setExperienceYears] = useState('5');
  const [consultationFee, setConsultationFee] = useState('1000');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await createDoctor({
        name: name.trim(),
        email: email.trim(),
        specialization: specialization.trim(),
        department: department.trim(),
        qualifications: ['MBBS', 'MD'],
        experienceYears: Number(experienceYears),
        consultationFee: Number(consultationFee),
      });
      setName('');
      setEmail('');
      setSpecialization('');
      setDepartment('');
      await onCreated();
      onClose();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to create doctor'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Doctor Profile"
      description="Create a new clinician available for patient appointment booking."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <InputField
          label="Full Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Dr. Arjun Sen"
          required
          autoFocus
        />
        <InputField
          label="Email Address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="arjun.sen@mediorbit.dev"
          required
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="Department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="Orthopedics"
            required
          />
          <InputField
            label="Specialization"
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
            placeholder="Sports Medicine"
            required
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="Experience (years)"
            type="number"
            min={0}
            max={70}
            value={experienceYears}
            onChange={(e) => setExperienceYears(e.target.value)}
            required
          />
          <InputField
            label="Consultation Fee (INR)"
            type="number"
            min={0}
            value={consultationFee}
            onChange={(e) => setConsultationFee(e.target.value)}
            required
          />
        </div>

        {error && (
          <p role="alert" className="text-xs text-red-300">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={submitting}>
            Create Doctor
          </Button>
        </div>
      </form>
    </Modal>
  );
}
